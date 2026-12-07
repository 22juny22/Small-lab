export async function discoverReferences(query,{limit=10,transport=fetch}={}){
 if(typeof query!=='string'||!query.trim()||query.length>500)throw Error('Public search query (1–500 characters) required');
 if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('limit must be an integer from 1 to 50');
 const url='https://api.crossref.org/works?query.bibliographic='+encodeURIComponent(query.trim())+'&rows='+limit;
 const result={query:query.trim(),source:'Crossref',url,checked_at:new Date().toISOString(),scope:'metadata discovery only; no claim support or exhaustive novelty verification',candidates:[]};
 let body;try{const r=await transport(url,{headers:{Accept:'application/json'},...(typeof AbortSignal!=='undefined'?{signal:AbortSignal.timeout(20000)}:{})});if(!r.ok)return {...result,status:'unavailable',http_status:r.status};body=await r.json();}catch{return {...result,status:'unavailable'};}
 if(!Array.isArray(body?.message?.items))return {...result,status:'invalid-response'};
 const seen=new Set();for(const m of body.message.items){const doi=typeof m.DOI==='string'?m.DOI.trim().toLowerCase():'';if(!/^10\.\d{4,9}\/\S+$/.test(doi)||seen.has(doi)||!m.title?.[0])continue;seen.add(doi);result.candidates.push({doi,title:m.title[0],authors:(m.author||[]).map(a=>({given:a.given||'',family:a.family||a.name||''})),journal:m['container-title']?.[0]||null,year:(m['published-print']||m['published-online']||m.published||m.issued)?.['date-parts']?.[0]?.[0]||null,type:m.type||null,url:m.URL||'https://doi.org/'+doi,verification_status:'metadata-candidate',claim_support:'unverified'});}
 return {...result,status:'completed',total_results:body.message['total-results']??null};
}
