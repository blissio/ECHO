const plans={
 authorized_administration:{title:'Authorized administration',test:'Request the approved change, named operator and allowed account/host/time scope. Compare the recorded actions with that scope.',weaken:'The owner denies the activity, the time is outside approval, or the actions exceed the change.'},
 credential_misuse:{title:'Credential misuse',test:'Request independent authentication, device, MFA and account-owner evidence. Trace the session to a specific host before attributing it.',weaken:'Independent identity records and an approved change explain the same actions and session.'},
 shared_infrastructure:{title:'Shared infrastructure or NAT',test:'Request NAT, DHCP, VPN and proxy mappings for the precise source time. Check whether separate devices shared the address.',weaken:'Independent host/session records identify one device and rule out address sharing for that interval.'},
 unrelated_activity:{title:'Unrelated activity',test:'Request process-instance, host and session telemetry; validate clocks and compare the proposed connection against a competing unrelated explanation.',weaken:'Independent records establish the same specific process/session across the events.'}
};
export function hypothesisWorkbench(result,esc){
 const chosen=new Set((result.analysis?.hypotheses||[]).map(h=>h.type));
 return `<details class="hypothesis-workbench"><summary>Test competing explanations</summary><p>Choose evidence that could distinguish explanations. These are investigation tests, not findings. A verified field match alone does not confirm any explanation.</p>${Object.entries(plans).map(([key,plan])=>`<section><h3>${esc(plan.title)}${chosen.has(key)?' · suggested by this model response':''}</h3><p><b>Test:</b> ${esc(plan.test)}</p><p><b>What could weaken it:</b> ${esc(plan.weaken)}</p></section>`).join('')}</details>`;
}
