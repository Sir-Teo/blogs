// Packs small whole numbers close to their real information content (adaptive binary range coder, as in LZMA).
#include <stdint.h>
#include <string.h>
typedef uint16_t Prob;
typedef struct{const uint8_t*p;uint32_t range,code;}Dec;
static void dec_start(Dec*d,const uint8_t*p){d->p=p+1;d->range=0xffffffffu;d->code=0;for(int i=0;i<4;i++)d->code=d->code<<8|*d->p++;}
static inline int dec_bit(Dec*d,Prob*q){uint32_t b=(d->range>>12)**q;int r;if(d->code<b){d->range=b;*q+=(4096-*q)>>5;r=0;}else{d->code-=b;d->range-=b;*q-=*q>>5;r=1;}while(d->range<1u<<24){d->range<<=8;d->code=d->code<<8|*d->p++;}return r;}
// one signed number: zero?, sign, then size in unary, with its own set of odds per context (32 odds each)
#define ODDS 32
static inline int dec_num(Dec*d,Prob*q){if(!dec_bit(d,q))return 0;int s=dec_bit(d,q+1),m=1,i=2;while(m<200&&dec_bit(d,q+i)){m++;if(i<ODDS-1)i++;}return s?-m:m;}
static void odds(Prob*q,long n){for(long i=0;i<n;i++)q[i]=2048;}
#ifndef __wasm__
#include <stdlib.h>
typedef struct{uint8_t*o;long n;uint64_t low;uint32_t range;uint8_t cache;long pend;}Enc;
static void shift(Enc*e){if((uint32_t)e->low<0xff000000u||(e->low>>32)){uint8_t c=e->cache;do{e->o[e->n++]=c+(uint8_t)(e->low>>32);c=0xff;}while(--e->pend);e->cache=(uint8_t)(e->low>>24);}e->pend++;e->low=(e->low&0x00ffffffu)<<8;}
static void enc_bit(Enc*e,Prob*q,int b){uint32_t z=(e->range>>12)**q;if(!b){e->range=z;*q+=(4096-*q)>>5;}else{e->low+=z;e->range-=z;*q-=*q>>5;}while(e->range<1u<<24){e->range<<=8;shift(e);}}
static void enc_num(Enc*e,Prob*q,int v){if(!v){enc_bit(e,q,0);return;}enc_bit(e,q,1);enc_bit(e,q+1,v<0);int m=v<0?-v:v,i=2;for(int k=1;k<200;k++){enc_bit(e,q+i,k<m);if(k>=m)break;if(i<ODDS-1)i++;}}
// numbers in rows x cols; context = column group (cols/cg) ; returns bytes
long pack_rows(const int8_t*v,long rows,long cols,long cg,uint8_t*out){long nc=(cols+cg-1)/cg;Prob*q=malloc(nc*ODDS*2);odds(q,nc*ODDS);Enc e={out,0,0,0xffffffffu,0,1};for(long r=0;r<rows;r++)for(long c=0;c<cols;c++)enc_num(&e,q+c/cg*ODDS,v[r*cols+c]);for(int i=0;i<5;i++)shift(&e);free(q);return e.n;}
#endif
static void unpack_rows(const uint8_t*in,long rows,long cols,long cg,int8_t*v,Prob*q){Dec d;odds(q,(cols+cg-1)/cg*ODDS);dec_start(&d,in);for(long r=0;r<rows;r++)for(long c=0;c<cols;c++)v[r*cols+c]=dec_num(&d,q+c/cg*ODDS);}
