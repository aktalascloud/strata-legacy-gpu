#include <ggml.h>
#include <immintrin.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>
static inline __m256 load8(const uint16_t *p){
 return _mm256_castsi256_ps(_mm256_set_m128i(_mm_unpackhi_epi16(_mm_setzero_si128(),_mm_loadu_si128((const __m128i*)p)),_mm_unpacklo_epi16(_mm_setzero_si128(),_mm_loadu_si128((const __m128i*)p))));
}
static inline float half(float v, uint16_t& h){
 __m128i bits=_mm_cvtps_ph(_mm_set1_ps(v),0);
 h=(uint16_t)_mm_extract_epi16(bits,0);
 return _mm_cvtss_f32(_mm_cvtph_ps(bits));
}
static float dot(const float *x,const float*y){
 __m256 a=_mm256_mul_ps(_mm256_loadu_ps(x),_mm256_loadu_ps(y));
 for(int j=8;j<32;j+=8)a=_mm256_add_ps(a,_mm256_mul_ps(_mm256_loadu_ps(x+j),_mm256_loadu_ps(y+j)));
 __m128 z=_mm_add_ps(_mm256_extractf128_ps(a,1),_mm256_castps256_ps128(a));
 z=_mm_hadd_ps(z,z);return _mm_cvtss_f32(_mm_hadd_ps(z,z));
}
static void fit4(const float*x,uint8_t*y){
 uint16_t h[2];memcpy(h,y,4);
 float d=ggml_fp16_to_fp32(h[0]),m=ggml_fp16_to_fp32(h[1]);
 if(d<=0)return;
 uint8_t *s=y+4;
 for(int g=0;g<8;g++,x+=32){
  int a=g<4?s[g]&63:((s[g+4]&15)|((s[g-4]>>6)<<4));
  int b=g<4?s[g+4]&63:((s[g+4]>>4)|((s[g]>>6)<<4));
  float best=INFINITY;
  int ba=a,bb=b;
  for(int u=std::max(1,a-2);u<=std::min(63,a+2);u++){
   const __m256 step=_mm256_set1_ps(d*u),inv=_mm256_set1_ps(1.f/(d*u));
   for(int v=std::max(0,b-3);v<=std::min(63,b+3);v++){
    __m256 shift=_mm256_set1_ps(v*m);
    float e[32];
    for(int i=0;i<32;i+=8){
     __m256 z=_mm256_add_ps(_mm256_loadu_ps(x+i),shift);
     __m256 q=_mm256_round_ps(_mm256_mul_ps(z,inv),0);
     q=_mm256_max_ps(_mm256_setzero_ps(),_mm256_min_ps(_mm256_set1_ps(15.f),q));
     _mm256_storeu_ps(e+i,_mm256_sub_ps(z,_mm256_mul_ps(q,step)));
    }
    float err=dot(e,e);
    if(err<best){best=err;ba=u;bb=v;}
   }
  }
  if(g<4){s[g]=(s[g]&192)|ba;s[g+4]=(s[g+4]&192)|bb;}
  else{s[g+4]=(ba&15)|((bb&15)<<4);s[g-4]=(s[g-4]&63)|((ba>>4)<<6);s[g]=(s[g]&63)|((bb>>4)<<6);}
  uint8_t*q=y+16+32*(g/2);
  for(int i=0;i<32;i++){
   int l=std::clamp(_mm_cvtss_si32(_mm_set_ss((x[i]+m*bb)/(d*ba))),0,15);
   q[i]=g%2?((q[i]&15)|(l<<4)):((q[i]&240)|l);
  }
 }
}
extern "C" __declspec(dllexport) int convert(const uint16_t*src,uint8_t*dst,int rows,int cols,int type,double *res){
 if(type!=12 || rows<=0 || cols<=0 || cols%256)return 1;
 auto t=(ggml_type)type;auto traits=ggml_get_type_traits(t);
 size_t nb=ggml_row_size(t,cols);
 std::vector<float> x(cols),z(cols);
 double energy=0,err=0,ref=0;
 for(int i=0;i<rows;i++,src+=cols,dst+=nb){
  for(int j=0;j<cols;j+=8)_mm256_storeu_ps(&x[j],load8(src+j));
  traits->from_float_ref(x.data(),dst,cols);
  traits->to_float(dst,z.data(),cols);
  for(int j=0;j<cols;j++){double a=x[j],e=a-z[j];energy+=a*a;ref+=e*e;}
  if(type==12){
   for(int j=0;j<cols;j+=256){
    uint8_t out[144];float temp[256];
    memcpy(out,dst+144*(j/256),144);fit4(&x[j],out);
    traits->to_float(out,temp,256);
    double before=0,after=0;
    for(int k=0;k<256;k++){double u=x[j+k]-z[j+k],v=x[j+k]-temp[k];before+=u*u;after+=v*v;}
    if(after<before)memcpy(dst+144*(j/256),out,144);
   }
  }
  traits->to_float(dst,z.data(),cols);
  for(int j=0;j<cols;j++){double e=x[j]-z[j];err+=e*e;}
 }
 res[0]=energy;res[1]=err;res[2]=ref;
 return !std::isfinite(err)||!std::isfinite(energy)||err>ref*1.000001;
}
