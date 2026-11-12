export default {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  devIndicators: false,
  images:{qualities:[60,75]},
  async redirects(){return ['camera','view','q','category','favorites'].map(key=>({source:'/',has:[{type:'query',key}],destination:'/pantau',permanent:false}));},
  async headers() {
    return [{source:'/:path*',headers:[
      {key:'X-Robots-Tag',value:'noindex, nofollow'},
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(self), fullscreen=(self)'}
    ]}];
  }
};
