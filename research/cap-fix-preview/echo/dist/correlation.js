export function proposeCorrelations(events, {windowSeconds=300,fields=['user','ip','session','process'],existingLinks=[],limit=150}={}) {
  if(!Number.isFinite(windowSeconds)||windowSeconds<1||windowSeconds>86400)throw Error('Correlation window must be 1–86400 seconds.');
  const ordered=[...events].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)), known=new Set(existingLinks.map(l=>[l.from,l.to].sort().join('|'))),links=[];let comparisons=0,totalCandidates=0,comparisonLimitReached=false;
  const value=v=>String(v||'').trim().toLowerCase();
  outer: for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){
    const a=ordered[i],b=ordered[j],delta=(Date.parse(b.timestamp)-Date.parse(a.timestamp))/1000;if(delta>windowSeconds)break;
    if(comparisons>=100000){comparisonLimitReached=true;break outer;} comparisons++;
    if(known.has([a.id,b.id].sort().join('|'))||a.provenance?.sha256&&a.provenance.sha256===b.provenance?.sha256||!a.provenance&&!b.provenance&&a.source===b.source)continue;
    const x=a.fields||{},y=b.fields||{},basis=[];
    if(fields.includes('user')&&value(x.user)&&value(x.user)===value(y.user)&&(!x.domain&&!y.domain||value(x.domain)===value(y.domain)))basis.push(`same account “${x.domain?x.domain+'\\':''}${x.user}”`);
    if(fields.includes('ip')){const ipsA=[x.sourceIp,x.destinationIp].filter(Boolean),ipsB=[y.sourceIp,y.destinationIp].filter(Boolean);for(const ip of [...new Set(ipsA)])if(ipsB.some(p=>value(p)===value(ip)))basis.push(`shared IP ${ip}`);}
    if(fields.includes('session')&&x.sessionId&&value(x.sessionId)===value(y.sessionId)&&x.host&&value(x.host)===value(y.host))basis.push(`same host-scoped session ${x.sessionId}`);
    if(fields.includes('process')&&x.process&&value(x.process)===value(y.process)&&x.host&&value(x.host)===value(y.host))basis.push(`same process name on ${x.host}`);
    if(!basis.length)continue;
    totalCandidates++;
    if(links.length>=limit)continue;
    let hash=14695981039346656037n;for(const c of a.id+'|'+b.id){hash^=BigInt(c.charCodeAt(0));hash=BigInt.asUintN(64,hash*1099511628211n);}
    links.push({id:`C-${hash.toString(16)}`,from:a.id,to:b.id,status:'proposed',kind:'correlation',reason:`Candidate: ${basis.join('; ')}; timestamps ${Math.round(delta)} seconds apart. This is a field match, not proof of causation. Shared accounts, NAT, routine administration and clock assumptions may explain it.`});

  }
  return {links,truncated:totalCandidates>links.length||comparisonLimitReached,comparisons,totalCandidates,candidateCountExact:!comparisonLimitReached,comparisonLimitReached};
}

export function correlationSummary(result){
  const shown=result.links.length,total=result.totalCandidates??shown;
  if(result.candidateCountExact===false)return `Showing ${shown} of at least ${total} possible connections. Comparison limit reached; the total is unknown. Narrow the window or source collection before interpreting coverage.`;
  if(total>shown)return `Showing ${shown} of ${total} possible connections. ${total-shown} more available in this search. Add this batch, then search again to review remaining candidates. Existing decisions are retained.`;
  return `Showing all ${shown} possible connections found in this search. This does not establish source completeness or a final incident verdict.`;
}
