#include "codec.h"
void unpack(const uint8_t*in,long rows,long cols,long cg,int8_t*v){static Prob q[65536*2];unpack_rows(in,rows,cols,cg,v,q);}
