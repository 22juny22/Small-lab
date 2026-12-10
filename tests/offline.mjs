const original=globalThis.fetch;
globalThis.fetch=(url,...args)=>{const target=new URL(typeof url==='string'?url:url.url||url.href);if(!['127.0.0.1','localhost','[::1]'].includes(target.hostname))throw Error('Offline test: external network blocked');return original(url,...args);};
