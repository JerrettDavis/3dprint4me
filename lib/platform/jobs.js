export function createPlatformJobs({env=process.env,drain,cleanup,expire,spoolman,statements,bookkeeping,billing,billingTax,billingDelivery,workDispatch,now=()=>Date.now(),onError=()=>{}}) {
  const running=new Set();
  const next={push:-Infinity,expiry:-Infinity,cleanup:-Infinity,spoolman:-Infinity,statements:-Infinity,bookkeeping:-Infinity,billing:-Infinity,billingTax:-Infinity,billingDelivery:-Infinity,workDispatch:-Infinity};
  const schedule=[['push',15000,drain],['expiry',60000,expire],['cleanup',6*3600000,cleanup],...(spoolman?[['spoolman',5000,spoolman]]:[]),...(statements?[['statements',60000,statements]]:[]),...(bookkeeping?[['bookkeeping',300000,bookkeeping]]:[]),...(billing?[['billing',60000,billing]]:[]),...(billingTax?[['billingTax',60000,billingTax]]:[]),...(billingDelivery?[['billingDelivery',15000,billingDelivery]]:[]),...(workDispatch?[['workDispatch',15000,workDispatch]]:[])];
  return {async tick() {
    if(env.PLATFORM_JOBS_ENABLED!=='1')return;
    const started=[];
    for(const [name,interval,operation] of schedule) {
      if(running.has(name)||now()<next[name])continue;
      next[name]=now()+interval;running.add(name);
      started.push((async()=>{try{await operation();}catch{onError(name);}finally{running.delete(name);}})());
    }
    await Promise.all(started);
  }};
}
