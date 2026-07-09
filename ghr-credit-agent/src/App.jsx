import { useState } from "react";
import { Home, Upload, CheckCircle, Shield, AlertTriangle, CreditCard, User,
         Star, Award, ArrowRight, ExternalLink, Play, Download, Lock, Mail,
         RefreshCw, KeyRound } from "lucide-react";

// ─── BRAND PALETTE ────────────────────────────────────────────────────────────
const C = {
  navy:"#0B1D3E", navyMid:"#15347A", navyLight:"#1A4DB8",
  gold:"#C8921E", goldLight:"#FEF6E4", goldBorder:"#E8C870",
  green:"#156B3A", greenLight:"#EDFBF1",
  red:"#C1282B", redLight:"#FEF0F0",
  amber:"#B45309", amberLight:"#FFFBEB",
  purple:"#7C3AED", purpleLight:"#F5F3FF",
  white:"#FFFFFF", bg:"#F8FAFC",
  gray100:"#F3F4F6", gray200:"#E5E7EB",
  gray400:"#9CA3AF", gray500:"#6B7280", gray600:"#4B5563", gray700:"#374151", gray800:"#1E293B",
};

// ─── LINKS ────────────────────────────────────────────────────────────────────
const CREDIT_REPORT_URL    = "https://www.identityiq.com/get-all-your-reports-now.aspx?offercode=431135C2";
const CHECKOUT_VIDEO_URL   = "https://gethouseready.com/credit-analysis-explainer-page";
const FORECLOSURE_VIDEO_URL= "https://gethouseready.com/foreclosure-bailout-page";

// ─── EMAILJS CONFIG ───────────────────────────────────────────────────────────
// Setup: create a free account at emailjs.com
//  1. Add an Email Service (Gmail, Outlook, SMTP, etc.)
//  2. Create a Template — use these variables in your template:
//       {{to_name}}           — client's name or email
//       {{to_email}}          — recipient address
//       {{verification_code}} — the 6-digit code
//       {{email_type}}        — "verification" or "pin_reset"
//  3. Copy your Service ID, Template ID, and Public Key below.
// When these are blank the code auto-falls back to showing the code on screen.
const EMAILJS_SERVICE_ID  = "";   // e.g. "service_abc123"
const EMAILJS_TEMPLATE_ID = "";   // e.g. "template_xyz789"
const EMAILJS_PUBLIC_KEY  = "";   // e.g. "user_ABCDEFGHIJKLMNO"

// ─── EMAIL UTILITY ────────────────────────────────────────────────────────────
const emailConfigured = () =>
  EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY;

async function sendEmail(toEmail, toName, code, type = "verification") {
  if (!emailConfigured()) return { fallback: true, code };
  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id:  EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id:     EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: toEmail, to_name: toName || toEmail,
        verification_code: code,
        email_type: type,
        from_name: "Get House Ready",
      },
    }),
  });
  if (!res.ok) throw new Error("Email send failed");
  return { fallback: false };
}

// ─── STORAGE HELPERS ─────────────────────────────────────────────────────────
// Account key: ghr_acct:base64(email)  — stores {pin, analysis, pkg, addons, savedAt}
// Temp key:    ghr_tmp:base64(email)   — stores {code, expires, payload?} (verification / reset)
const b64 = (s) =>
  btoa(s.toLowerCase().trim()).replace(/\+/g,"a").replace(/\//g,"b").replace(/=/g,"");
const acctKey  = (email) => "ghr_acct:" + b64(email);
const tmpKey   = (email) => "ghr_tmp:"  + b64(email);
const gen6     = ()      => String(Math.floor(100000 + Math.random() * 900000));

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fileToBase64 = f => new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result.split(",")[1]); r.onerror=rej; r.readAsDataURL(f); });
const readText     = f => new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsText(f); });
const sc   = s => !s?C.gray400:s>=740?C.green:s>=670?C.amber:s>=580?C.red:"#7F1D1D";
const sl   = s => !s?"—":s>=800?"Exceptional":s>=740?"Very Good":s>=670?"Good":s>=580?"Fair":"Poor";
const fmt  = n => n!=null?"$"+Number(n).toLocaleString():"—";

function generatePDF(analysis, selectedPkg, selectedAddons, PACKAGES, ADDONS) {
  const a        = analysis;
  const basePkg  = PACKAGES.find(p => p.id === selectedPkg);
  const basePrice= basePkg ? basePkg.price - 99 : 0;
  const addonTotal = selectedAddons.size * 499;
  const total    = basePrice + addonTotal;

  const scColor  = s => !s?"#9CA3AF":s>=740?"#156B3A":s>=670?"#B45309":s>=580?"#C1282B":"#7F1D1D";
  const slLabel  = s => !s?"—":s>=800?"Exceptional":s>=740?"Very Good":s>=670?"Good":s>=580?"Fair":"Poor";
  const fmtN     = n => n!=null?`$${Number(n).toLocaleString()}`:"—";

  const scoreCircle = (score, bureau) => {
    const col = scColor(score);
    return `
      <div class="score-circle-wrap">
        <div class="score-circle" style="border-color:${col}; box-shadow:0 0 0 5px ${col}22;">
          <div class="score-num" style="color:${col};">${score||"—"}</div>
          <div class="score-label">${slLabel(score)}</div>
        </div>
        <div class="bureau-label">${bureau}</div>
      </div>`;
  };

  const stepTitles = {
    authorizedUser:   "Get Added as Authorized User to an Aged Account",
    rentalHistory:    "Add Rental History to Your Credit Report",
    paydownCards:     "Pay Down Credit Cards Below 30% Utilization",
    disputeNegatives: "Dispute Negative Items on Your Credit Report",
  };
  const stepColors = ["#0B1D3E","#15347A","#156B3A","#7C3AED"];

  const acceleratorSection = (a.accelerators||[]).map((acc, i) => {
    if (!acc.applicable) {
      return `<div class="acc-card na">
        <div class="acc-step na-step">${i+1}</div>
        <div class="acc-body"><div class="acc-title" style="color:#6B7280">Step ${i+1}: ${stepTitles[acc.id]||acc.id}</div>
        <div style="font-size:11px;color:#9CA3AF;margin-top:3px">${acc.id==="rentalHistory"?"Not applicable — not currently renting":"Not applicable for this credit profile"}</div></div>
        <div style="font-size:11px;color:#9CA3AF;font-style:italic">N/A</div></div>`;
    }
    const col = stepColors[i]||"#0B1D3E";
    let extra = "";
    if (acc.id === "paydownCards" && acc.cards?.length > 0) {
      extra += `<div style="margin-top:10px"><div style="font-size:11px;font-weight:700;color:#374151;margin-bottom:6px">Cards to Pay Down:</div>`;
      acc.cards.forEach(card => {
        extra += `<div class="card-row"><div style="flex:1"><div style="font-size:12px;font-weight:600;color:#1E293B">${card.name}</div><div style="font-size:10px;color:#6B7280">${fmtN(card.balance)} of ${fmtN(card.limit)} limit</div></div>
        <div style="text-align:center"><div style="font-size:16px;font-weight:800;color:#C1282B">${card.util}%</div><div style="font-size:9px;color:#9CA3AF">utilization</div></div>
        <div style="text-align:right"><div style="font-size:12px;font-weight:700;color:#156B3A">Pay ${fmtN(card.paydown)}</div><div style="font-size:9px;color:#9CA3AF">→ below 30%</div></div></div>`;
      });
      extra += `<div style="text-align:right;font-size:12px;font-weight:700;color:#0B1D3E;background:#FEF6E4;border:1px solid #E8C870;padding:7px 12px;border-radius:7px;margin-top:6px">Total Paydown Needed: ${fmtN(acc.totalPaydown)}</div></div>`;
    }
    if (acc.id === "disputeNegatives" && acc.items?.length > 0) {
      extra += `<div style="margin-top:10px"><div style="font-size:11px;font-weight:700;color:#374151;margin-bottom:6px">${acc.count} Negative Item${acc.count!==1?"s":""} to Dispute:</div>`;
      acc.items.slice(0,10).forEach(item => {
        extra += `<div class="card-row" style="background:#FEF0F0"><div style="flex:1"><div style="font-size:12px;font-weight:600;color:#1E293B">${item.creditor}</div><div style="font-size:10px;color:#6B7280">${item.type} • ${item.date}</div></div>${item.balance?`<div style="font-size:12px;font-weight:700;color:#C1282B">${fmtN(item.balance)}</div>`:""}</div>`;
      });
      if (acc.items.length > 10) extra += `<div style="font-size:11px;color:#6B7280;text-align:center;margin-top:4px">+${acc.items.length-10} additional items</div>`;
      extra += `</div>`;
    }
    return `<div class="acc-card" style="border-left-color:${col}">
      <div class="acc-header">
        <div class="acc-step" style="background:${col}"><div style="font-size:7px;font-weight:700;opacity:0.7">STEP</div><div style="font-size:17px;font-weight:900;line-height:1">${i+1}</div></div>
        <div style="flex:1"><div class="acc-title">${stepTitles[acc.id]||acc.id}</div>
        <div style="font-size:11px;color:#156B3A;font-weight:600;margin-top:2px">+${acc.impactMin}–${acc.impactMax} estimated points</div></div>
      </div>
      <div class="acc-detail">
        <div style="font-size:12px;color:#374151;line-height:1.6;margin-bottom:8px"><strong>Why this matters for you:</strong> ${acc.reason}</div>
        <div style="background:${col}10;border-radius:7px;padding:9px 11px;font-size:12px;color:#374151;line-height:1.5"><strong style="color:${col}">What we'll do:</strong> ${acc.action}</div>
        ${extra}
      </div>
    </div>`;
  }).join("");

  const studentSection = a.studentLoans?.detected ? `
    <div class="section purple-section">
      <div class="section-eyebrow" style="color:#7C3AED">🎓 STUDENT LOAN STRATEGY DETECTED</div>
      <div class="three-boxes">
        ${a.studentLoans.balance    ?`<div class="box" style="background:#F5F3FF"><div class="box-label" style="color:#7C3AED">TOTAL BALANCE</div><div class="box-val" style="color:#6D28D9">${fmtN(a.studentLoans.balance)}</div></div>`:""}
        ${a.studentLoans.payment    ?`<div class="box" style="background:#FEF0F0"><div class="box-label" style="color:#C1282B">CURRENT PAYMENT</div><div class="box-val" style="color:#C1282B">${fmtN(a.studentLoans.payment)}/mo</div></div>`:""}
        ${a.studentLoans.newPayment ?`<div class="box" style="background:#EDFBF1"><div class="box-label" style="color:#156B3A">WITH IDR PLAN</div><div class="box-val" style="color:#156B3A">${fmtN(a.studentLoans.newPayment)}/mo</div></div>`:""}
      </div>
      ${a.studentLoans.savings?`<div style="background:#F5F3FF;border:1px solid #DDD6FE;border-radius:8px;padding:10px 14px;font-size:13px;font-weight:700;color:#6D28D9;text-align:center;margin:10px 0">💰 Potential Monthly Savings with IDR: ${fmtN(a.studentLoans.savings)}</div>`:""}
      <div style="font-size:12px;color:#4B5563;line-height:1.6">Reducing your student loan payment improves your debt-to-income ratio, directly increasing the loan amount you qualify for.</div>
    </div>` : "";

  const foreclosureSection = a.foreclosure?.detected ? `
    <div class="section foreclosure-section">
      <div class="section-eyebrow" style="color:#FCA5A5">🚨 FORECLOSURE BAILOUT STRATEGY DETECTED</div>
      <div style="font-size:13px;color:rgba(255,255,255,0.9);line-height:1.7;margin-bottom:12px">
        Foreclosure is a <strong>process — not a final outcome.</strong> We have a specific playbook to slow that process down, protect your rights, and open doors you may not know exist.
      </div>
      ${a.foreclosure.creditor?`<div style="background:rgba(0,0,0,0.25);border-radius:8px;padding:9px 13px;font-size:12px;color:#FCA5A5;margin-bottom:10px"><strong style="color:#fff">Mortgage Servicer:</strong> ${a.foreclosure.creditor}${a.foreclosure.daysDelinquent?` • ${a.foreclosure.daysDelinquent} days delinquent`:""}</div>`:""}
      ${a.foreclosure.countyStateNote?`<div style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);border-radius:8px;padding:10px 13px;font-size:12px;color:rgba(255,255,255,0.9);line-height:1.55">💡 <strong>Assistance Funds:</strong> ${a.foreclosure.countyStateNote}</div>`:""}
    </div>` : "";

  const pkgData = PACKAGES.find(p=>p.id===selectedPkg);
  const packageSection = pkgData ? `
    <div class="section">
      <div class="section-eyebrow">RECOMMENDED PACKAGE</div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <div style="background:${pkgData.color};border-radius:10px;padding:10px 18px;color:#fff;font-size:16px;font-weight:800">${pkgData.name}</div>
        <div><div style="font-size:28px;font-weight:900;color:#C8921E">$${(pkgData.price-99).toLocaleString()}</div><div style="font-size:11px;color:#6B7280">after $99 analysis fee credit</div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${pkgData.features.map(f=>`<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:${f.ok?"#1E293B":"#9CA3AF"}">${f.ok?"✅":"✗"} <span style="${f.ok?"":"text-decoration:line-through"}">${f.text}</span></div>`).join("")}</div>
      ${selectedAddons.size>0?`<div style="margin-top:12px;border-top:1px solid #E5E7EB;padding-top:10px"><div style="font-size:11px;font-weight:700;color:#6B7280;margin-bottom:6px">SELECTED ADD-ONS</div>${ADDONS.filter(ao=>selectedAddons.has(ao.id)).map(ao=>`<div style="display:flex;justify-content:space-between;font-size:12px;color:#374151;margin-bottom:4px"><span>${ao.emoji} ${ao.name}</span><span style="font-weight:700">$${ao.price}</span></div>`).join("")}</div>`:""}
      <div style="margin-top:12px;background:#0B1D3E;border-radius:10px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:14px;font-weight:800;color:#fff">Total Investment</span>
        <span style="font-size:26px;font-weight:900;color:#C8921E">$${total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
      </div>
    </div>` : "";

  const impactMin = (a.accelerators||[]).filter(x=>x.applicable).reduce((s,x)=>s+(x.impactMin||0),0);
  const impactMax = (a.accelerators||[]).filter(x=>x.applicable).reduce((s,x)=>s+(x.impactMax||0),0);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Credit Action Plan — ${a.clientName||"Client"}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #fff; color: #1E293B; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { margin: 0.55in 0.6in; size: letter; }

  .page-header { background: linear-gradient(135deg, #0B1D3E, #15347A); padding: 22px 28px; display: flex; align-items: center; justify-content: space-between; border-bottom: 4px solid #C8921E; }
  .logo-wrap { display: flex; align-items: center; gap: 10px; }
  .logo-icon { background: #C8921E; border-radius: 8px; padding: 7px; display: flex; }
  .logo-icon svg { width: 20px; height: 20px; }
  .logo-name { font-size: 15px; font-weight: 900; color: #fff; letter-spacing: -0.3px; line-height: 1.1; }
  .logo-sub { font-size: 8px; font-weight: 700; color: #C8921E; letter-spacing: 1.5px; }
  .header-right { text-align: right; color: #fff; }
  .header-right .report-title { font-size: 10px; color: #94A3B8; }
  .header-right .client-name { font-size: 14px; font-weight: 700; }
  .header-right .report-date { font-size: 10px; color: #94A3B8; margin-top: 2px; }

  .content { padding: 0; }
  .section { background: #fff; border: 1px solid #E5E7EB; border-radius: 14px; padding: 18px 20px; margin: 14px 0; page-break-inside: avoid; }
  .section-eyebrow { font-size: 10px; font-weight: 800; letter-spacing: 1px; color: #C8921E; margin-bottom: 12px; }
  .purple-section { border: 2px solid #DDD6FE; }
  .foreclosure-section { background: linear-gradient(135deg, #7F1D1D, #991B1B); border: none; color: #fff; }

  .scores-wrap { display: flex; justify-content: center; gap: 24px; flex-wrap: wrap; margin-bottom: 16px; }
  .score-circle-wrap { text-align: center; }
  .score-circle { width: 80px; height: 80px; border-radius: 50%; border: 3px solid #ccc; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0 auto; }
  .score-num { font-size: 22px; font-weight: 900; line-height: 1; }
  .score-label { font-size: 8px; color: #6B7280; margin-top: 1px; }
  .bureau-label { font-size: 9px; font-weight: 700; color: #6B7280; margin-top: 5px; text-transform: uppercase; letter-spacing: 0.5px; }

  .three-boxes { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .box { flex: 1 1 90px; border-radius: 9px; padding: 10px 13px; text-align: center; }
  .box-label { font-size: 9px; font-weight: 700; text-transform: uppercase; margin-bottom: 3px; }
  .box-val { font-size: 22px; font-weight: 900; }

  .findings-list { margin-top: 14px; padding-top: 12px; border-top: 1px solid #E5E7EB; }
  .finding-row { display: flex; align-items: flex-start; gap: 7px; margin-bottom: 6px; font-size: 12px; color: #374151; line-height: 1.5; }

  .message-box { background: linear-gradient(135deg, #0B1D3E, #15347A); border-radius: 13px; padding: 15px 18px; margin: 14px 0; display: flex; gap: 12px; align-items: flex-start; page-break-inside: avoid; }
  .message-icon { background: #C8921E; border-radius: 7px; padding: 6px; flex-shrink: 0; }
  .message-eyebrow { font-size: 10px; font-weight: 700; color: #C8921E; margin-bottom: 4px; }
  .message-text { font-size: 12px; color: #fff; line-height: 1.7; }

  .acc-card { border: 2px solid #E5E7EB; border-left: 4px solid #0B1D3E; border-radius: 10px; background: #fff; margin-bottom: 9px; page-break-inside: avoid; overflow: hidden; }
  .acc-card.na { opacity: 0.45; }
  .acc-header { display: flex; align-items: center; gap: 12px; padding: 12px 15px; }
  .acc-step { width: 42px; height: 42px; border-radius: 9px; background: #0B1D3E; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; }
  .acc-step.na-step { background: #E5E7EB; color: #9CA3AF; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; }
  .acc-title { font-size: 13px; font-weight: 700; color: #1E293B; }
  .acc-detail { padding: 0 15px 14px; border-top: 1px solid #F3F4F6; padding-top: 12px; }
  .card-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; background: #FEF0F0; border-radius: 7px; margin-bottom: 4px; }

  .guarantee-box { background: linear-gradient(135deg, #156B3A, #14532D); border-radius: 14px; padding: 20px 24px; margin: 14px 0; text-align: center; page-break-inside: avoid; }
  .guarantee-title { font-size: 17px; font-weight: 900; color: #fff; margin-bottom: 8px; }
  .guarantee-text { font-size: 12px; color: #BBF7D0; line-height: 1.65; max-width: 460px; margin: 0 auto 10px; }
  .guarantee-note { display: inline-block; background: rgba(255,255,255,0.12); border-radius: 7px; padding: 5px 12px; font-size: 10px; color: #86EFAC; }

  .pdf-footer { margin-top: 20px; text-align: center; padding: 10px 0 6px; border-top: 1px solid #E5E7EB; }
  .pdf-footer-logo { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 5px; }
  .pdf-footer p { font-size: 10px; color: #9CA3AF; margin-bottom: 2px; }
  .pts-badge { display: inline-block; background: #EDFBF1; border: 2px solid #156B3A33; border-radius: 9px; padding: 8px 14px; text-align: center; }
  .pts-num { font-size: 20px; font-weight: 900; color: #156B3A; }
  .pts-label { font-size: 8px; color: #156B3A; font-weight: 700; }

  @media print {
    .no-print { display: none !important; }
    a { color: inherit; text-decoration: none; }
  }
</style>
</head>
<body>

<!-- HEADER -->
<div class="page-header">
  <div class="logo-wrap">
    <div class="logo-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="#0B1D3E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    </div>
    <div>
      <div class="logo-name">GET HOUSE READY</div>
      <div class="logo-sub">CREDIT SOLUTIONS</div>
    </div>
  </div>
  <div class="header-right">
    <div class="report-title">Credit Action Plan Report</div>
    <div class="client-name">${a.clientName||"Valued Client"}</div>
    <div class="report-date">${new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}</div>
  </div>
</div>

<div class="content" style="padding:0 0 20px">

  <!-- SCORES -->
  <div class="section" style="margin-top:16px">
    <div class="section-eyebrow">CREDIT SCORE SUMMARY</div>
    <div class="scores-wrap">
      ${scoreCircle(a.scores?.eq,"Equifax")}
      ${scoreCircle(a.scores?.tu,"TransUnion")}
      ${scoreCircle(a.scores?.ex,"Experian")}
    </div>
    <div class="three-boxes">
      <div class="box" style="background:#F3F4F6"><div class="box-label" style="color:${scColor(a.middle)}">Middle Score</div><div class="box-val" style="color:${scColor(a.middle)}">${a.middle||"—"}</div></div>
      <div class="box" style="background:#EDFBF1"><div class="box-label" style="color:#156B3A">Target Score</div><div class="box-val" style="color:#156B3A">${a.target||"—"}</div></div>
      <div class="box" style="background:#FFFBEB"><div class="box-label" style="color:#B45309">Est. Timeline</div><div class="box-val" style="font-size:16px;color:#B45309">90 days</div></div>
      <div class="pts-badge"><div class="pts-num">+${impactMin}–${impactMax}</div><div class="pts-label">POTENTIAL POINTS</div></div>
    </div>
    ${a.findings?.length?`<div class="findings-list"><div style="font-size:10px;font-weight:700;color:#6B7280;margin-bottom:6px">KEY FINDINGS</div>${a.findings.map(f=>`<div class="finding-row">⚠️ ${f}</div>`).join("")}</div>`:""}
  </div>

  <!-- MESSAGE -->
  ${a.message?`<div class="message-box">
    <div class="message-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="#0B1D3E" stroke="#0B1D3E"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
    <div><div class="message-eyebrow">YOUR PATH TO HOMEOWNERSHIP</div><div class="message-text">${a.message}</div></div>
  </div>`:""}

  <!-- 4-STEP PLAN -->
  <div class="section">
    <div class="section-eyebrow">YOUR 4-STEP ACCELERATION PLAN — Follow in this exact order for maximum score increase</div>
    ${acceleratorSection}
    <div style="margin-top:8px;font-size:9px;color:#9CA3AF;text-align:center;font-style:italic">* Estimates based on typical results. Individual results vary based on credit profile and compliance with the plan.</div>
  </div>

  ${studentSection}
  ${foreclosureSection}

  <!-- GUARANTEE -->
  <div class="guarantee-box">
    <div style="font-size:26px;margin-bottom:6px">🏆</div>
    <div class="guarantee-title">OUR SCORE IMPROVEMENT GUARANTEE</div>
    <div class="guarantee-text">Follow our 4-step plan in the recommended order and <strong style="color:#fff">we GUARANTEE your credit score will increase.</strong> This is our commitment to your journey to homeownership.</div>
    <div class="guarantee-note">*Applies when all recommended services are followed as prescribed and in order</div>
  </div>

  ${packageSection}

  <!-- FOOTER -->
  <div class="pdf-footer">
    <div class="pdf-footer-logo">
      <div style="background:#C8921E;border-radius:6px;padding:5px">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0B1D3E" stroke-width="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      </div>
      <div style="font-size:13px;font-weight:900;color:#0B1D3E">GET HOUSE READY</div>
    </div>
    <p>© ${new Date().getFullYear()} Get House Ready | Credit Solutions | gethouseready.com</p>
    <p>This report is for informational purposes only. Individual credit results vary. Score improvement is guaranteed only when all recommended steps are followed in prescribed order.</p>
  </div>

</div>
</body>
</html>`;

  return html;
}

// ─── AI SYSTEM PROMPT ─────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are an expert credit analyst for Get House Ready, a company that helps people with low credit scores achieve homeownership. Analyze the credit report and return ONLY raw valid JSON — no markdown, no backticks, no explanation.

REPORT FORMAT COMPATIBILITY — You must accurately parse credit reports from ANY of these common formats:
- Xactus (formerly Informative Research / Credit Plus): lender-grade tri-merge reports with bureau-separated tradeline sections, risk score summaries, and FCRA-compliant formatting. Scores appear in a header score grid and may be labeled "Beacon 5.0" (Equifax), "Classic 04" or "Empirica" (TransUnion), or "FICO Risk Score v2/v3" (Experian).
- MyScoreIQ: consumer credit monitoring format with visual score displays, account summary cards, utilization percentages, and negative item listings. Scores are prominently shown in a score summary section near the top.
- Cisco credit reports: extract all available bureau scores and tradeline data from the Cisco-formatted output.
- Standard tri-merge text or PDF format from any lender or consumer source.
- Any other standard consumer or mortgage-grade credit report (CoreLogic, Factual Data, Credco, etc.).

Score identification rules: Look for 3-digit numbers between 300-850 associated with any of these labels: Equifax/EQ/EFX/Beacon, TransUnion/TU/TRU/Classic/Empirica, Experian/EX/EXP/FICO. If only one or two bureau scores are visible, use what is available and set others to null. Never fabricate a score.

Return exactly this structure:
{
  "clientName": "Full name from report or Valued Client",
  "scores": {"eq": number_or_null, "tu": number_or_null, "ex": number_or_null},
  "middle": number,
  "target": number,
  "timeline": "90 days",
  "accelerators": [
    {"id":"authorizedUser","applicable":true,"impactMin":20,"impactMax":40,"reason":"specific reason from their credit profile","action":"Our Get House Ready tradeline service adds you to a 5+ year aged account with 100% on-time payment history for 120 days — this immediately boosts your score by piggybacking on established credit"},
    {"id":"rentalHistory","applicable":boolean,"isRenter":boolean,"impactMin":10,"impactMax":25,"reason":"explanation","action":"What the rental reporting service will do"},
    {"id":"paydownCards","applicable":boolean,"impactMin":0,"impactMax":0,"reason":"specific utilization details from their cards","action":"Targeted paydown strategy description","cards":[{"name":"Card Name","balance":0,"limit":0,"util":0,"paydown":0}],"totalPaydown":0},
    {"id":"disputeNegatives","applicable":boolean,"impactMin":0,"impactMax":0,"reason":"specific negative items found","action":"While we dispute your negative items with all three bureaus, you can begin house shopping","items":[{"creditor":"Name","type":"Collection/Late/Chargeoff/Bankruptcy","balance":0,"date":"approx date"}],"count":0}
  ],
  "studentLoans":{"detected":false,"balance":null,"payment":null,"consolidate":false,"idr":false,"newPayment":null,"savings":null},
  "chexSystems":false,
  "evictions":false,
  "foreclosure":{"detected":false,"creditor":null,"daysDelinquent":null,"stage":"none","urgency":"low","countyStateNote":""},
  "package":"ultimate",
  "packageReason":"Specific reason this package fits their credit situation",
  "findings":["Most critical finding","Second finding","Third finding"],
  "message":"Warm, personalized 2-3 sentence message about their specific path to homeownership"
}

CRITICAL RULES:
1. authorizedUser: applicable=true for almost everyone unless score is already 750+
2. rentalHistory: applicable=true AND isRenter=true ONLY if evidence of rental payments or landlord info exists — default applicable=false if unclear
3. paydownCards: applicable=true if ANY card is above 30% utilization; calculate from actual balances and limits
4. disputeNegatives: applicable=true if ANY collections, late payments, charge-offs, or derogatory marks exist
5. Use actual creditor names, balances, and dates — be specific
6. timeline: always return exactly "90 days"
7. target score: 680 if middle<580, 720 if 580<=middle<680, 760 if 680<=middle<720
8. foreclosure detection: detected=true if mortgage 90+ days delinquent, labeled "foreclosure" or "NOD", or public records show foreclosure; set stage/urgency/creditor/countyStateNote accordingly
9. package: "foreclosureBailout" if foreclosure detected; "vip" if no foreclosure AND rentalHistory not applicable; otherwise "ultimate"
10. JSON SAFETY: escape double-quotes as \\", replace literal newlines with spaces, never leave strings unterminated
11. ARRAY SIZE LIMITS — keep the response compact: disputeNegatives.items: maximum 12 items (pick the highest-balance or most recent); paydownCards.cards: maximum 6 cards; findings: exactly 3 items. Do NOT list every tradeline — summarize counts instead.
12. STRING SAFETY — every string value must be plain ASCII: no curly quotes, no em-dashes, no line breaks, no tab characters, no unescaped double-quotes inside values. If a creditor name contains a quote character replace it with an apostrophe. Keep all string values under 200 characters.`;

// ─── PACKAGES ─────────────────────────────────────────────────────────────────
const PACKAGES = [
  { id:"ultimate", name:"The Ultimate Package", price:1999, badge:"RECOMMENDED", badgeColor:C.green, color:C.navy,
    features:[{text:"Authorized User Tradelines (120 days)",ok:true},{text:"Rental History Reporting",ok:true},{text:"Credit Card Paydown Strategy",ok:true},{text:"Negative Item Dispute Service",ok:true},{text:"$99 Analysis Fee Credited Back",ok:true},{text:"Priority Client Support",ok:true}] },
  { id:"vip", name:"The VIP Package", price:1799, badge:"BEST VALUE", badgeColor:C.gold, color:C.navyMid,
    features:[{text:"Authorized User Tradelines (120 days)",ok:true},{text:"Rental History Reporting",ok:false},{text:"Credit Card Paydown Strategy",ok:true},{text:"Negative Item Dispute Service",ok:true},{text:"$99 Analysis Fee Credited Back",ok:true},{text:"Priority Client Support",ok:true}] },
  { id:"foreclosureBailout", name:"Foreclosure Bailout Plan", price:2999, badge:"URGENT RESPONSE", badgeColor:C.red, color:"#7F1D1D",
    features:[{text:"Foreclosure Timeline Stall Strategy",ok:true},{text:"County & State Assistance Fund Search",ok:true},{text:"Authorized User Tradelines (120 days)",ok:true},{text:"Negative Item Dispute Service (All 3 Bureaus)",ok:true},{text:"Attorney Referral Network Access",ok:true},{text:"$99 Analysis Fee Credited Back",ok:true},{text:"Emergency Priority Support",ok:true}] },
];

const ADDONS = [
  { id:"studentLoan", emoji:"🎓", name:"Student Loan Consolidation & IDR", desc:"We handle your federal loan consolidation and Income-Driven Repayment application — dramatically reducing your monthly payment and improving your debt-to-income ratio for home qualification.", price:499 },
  { id:"chexSystems", emoji:"🏦", name:"ChexSystems / EWS Removal", desc:"Remove negative banking history from ChexSystems and Early Warning Services so you can open new bank accounts and improve your financial profile.", price:499 },
  { id:"eviction",    emoji:"🏠", name:"Eviction Record Removal", desc:"Professional work to remove eviction records from your background, improving rental and housing application results on your journey to homeownership.", price:499 },
];

const LOAD_STEPS = [
  "Reading your credit report...",
  "Analyzing scores across all 3 bureaus...",
  "Identifying your acceleration opportunities...",
  "Calculating score improvement potential...",
  "Building your personalized action plan...",
];

// ─── LOGO ─────────────────────────────────────────────────────────────────────
function Logo({ light }) {
  const [imgErr, setImgErr] = useState(false);
  if (!imgErr) {
    return <img src="https://gethouseready.com/wp-content/uploads/ghr-logo.png" alt="Get House Ready"
      onError={()=>setImgErr(true)} style={{height:46,objectFit:"contain",display:"block"}} />;
  }
  return (
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <div style={{background:C.gold,borderRadius:8,padding:7,display:"flex",flexShrink:0}}>
        <Home size={22} color={C.navy} strokeWidth={2.5} />
      </div>
      <div>
        <div style={{fontSize:16,fontWeight:900,color:light?C.white:C.navy,letterSpacing:"-0.3px",lineHeight:1.1}}>GET HOUSE READY</div>
        <div style={{fontSize:9,fontWeight:700,color:C.gold,letterSpacing:"1.5px"}}>CREDIT SOLUTIONS</div>
      </div>
    </div>
  );
}

// ─── SCORE CIRCLE ─────────────────────────────────────────────────────────────
function ScoreCircle({ score, bureau }) {
  const color = sc(score);
  return (
    <div style={{textAlign:"center"}}>
      <div style={{width:82,height:82,borderRadius:"50%",border:`3px solid ${color}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:C.white,margin:"0 auto",boxShadow:`0 0 0 5px ${color}15`}}>
        <div style={{fontSize:22,fontWeight:900,color,lineHeight:1}}>{score||"—"}</div>
        <div style={{fontSize:9,color:C.gray600,marginTop:1}}>{sl(score)}</div>
      </div>
      <div style={{fontSize:10,fontWeight:700,color:C.gray600,marginTop:5,textTransform:"uppercase",letterSpacing:"0.5px"}}>{bureau}</div>
    </div>
  );
}

// ─── ACCELERATOR CARD ─────────────────────────────────────────────────────────
const STEP_COLORS=[C.navy,C.navyMid,C.green,C.purple];
const STEP_BG=["#EEF2FF","#E8F0FE",C.greenLight,C.purpleLight];
const STEP_ICONS={authorizedUser:User,rentalHistory:Home,paydownCards:CreditCard,disputeNegatives:Shield};
const STEP_TITLES={authorizedUser:"Get Added as Authorized User to an Aged Account",rentalHistory:"Add Rental History to Your Credit Report",paydownCards:"Pay Down Credit Cards Below 30% Utilization",disputeNegatives:"Dispute Negative Items on Your Credit Report"};

function AcceleratorCard({ acc, step }) {
  const [open,setOpen]=useState(false);
  const color=STEP_COLORS[step]||C.navy;
  const bg=STEP_BG[step]||C.bg;
  const Icon=STEP_ICONS[acc.id]||Shield;
  if (!acc.applicable) return (
    <div style={{border:`1px solid ${C.gray200}`,borderRadius:10,padding:"12px 14px",background:C.gray100,opacity:0.5,display:"flex",alignItems:"center",gap:10}}>
      <div style={{width:34,height:34,borderRadius:8,background:C.gray200,display:"flex",alignItems:"center",justifyContent:"center",color:C.gray400,flexShrink:0}}><Icon size={15}/></div>
      <div style={{flex:1}}><div style={{fontSize:13,fontWeight:700,color:C.gray600}}>Step {step+1}: {STEP_TITLES[acc.id]}</div><div style={{fontSize:11,color:C.gray400,marginTop:2}}>{acc.id==="rentalHistory"?"Not applicable — not currently renting":"Not applicable for this credit profile"}</div></div>
      <div style={{fontSize:11,color:C.gray400,fontStyle:"italic",flexShrink:0}}>N/A</div>
    </div>
  );
  return (
    <div style={{border:`2px solid ${color}18`,borderLeft:`4px solid ${color}`,borderRadius:10,background:C.white,overflow:"hidden",boxShadow:"0 1px 6px rgba(0,0,0,0.06)"}}>
      <div onClick={()=>setOpen(!open)} style={{padding:"13px 15px",cursor:"pointer",display:"flex",alignItems:"center",gap:12}}>
        <div style={{width:44,height:44,borderRadius:10,background:color,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",color:C.white,flexShrink:0}}>
          <div style={{fontSize:8,fontWeight:700,opacity:0.75}}>STEP</div>
          <div style={{fontSize:18,fontWeight:900,lineHeight:1}}>{step+1}</div>
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:13,fontWeight:700,color:C.gray800}}>{STEP_TITLES[acc.id]}</div>
          <div style={{fontSize:11,color:C.green,fontWeight:600,marginTop:2}}>+{acc.impactMin}–{acc.impactMax} estimated points</div>
        </div>
        <div style={{background:`${color}12`,color,fontSize:11,fontWeight:700,padding:"3px 9px",borderRadius:20,flexShrink:0}}>{open?"▲ Less":"▼ Details"}</div>
      </div>
      {open&&(
        <div style={{padding:"0 15px 15px",borderTop:`1px solid ${color}15`}}>
          <div style={{paddingTop:12,display:"flex",flexDirection:"column",gap:10}}>
            <div style={{fontSize:13,color:C.gray700,lineHeight:1.6}}><strong style={{color:C.gray800}}>Why this matters for you:</strong> {acc.reason}</div>
            <div style={{background:bg,borderRadius:8,padding:10,fontSize:13,color:C.gray700,lineHeight:1.5}}><strong style={{color}}>What we'll do:</strong> {acc.action}</div>
            {acc.id==="paydownCards"&&acc.cards?.length>0&&(
              <div>
                <div style={{fontSize:12,fontWeight:700,color:C.gray700,marginBottom:6}}>Cards to Pay Down:</div>
                {acc.cards.map((card,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:C.redLight,borderRadius:8,marginBottom:5}}>
                    <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:C.gray800}}>{card.name}</div><div style={{fontSize:11,color:C.gray600}}>{fmt(card.balance)} of {fmt(card.limit)} limit</div></div>
                    <div style={{textAlign:"center"}}><div style={{fontSize:17,fontWeight:800,color:C.red}}>{card.util}%</div><div style={{fontSize:9,color:C.gray400}}>utilization</div></div>
                    <ArrowRight size={13} color={C.gray400}/>
                    <div style={{textAlign:"right"}}><div style={{fontSize:13,fontWeight:700,color:C.green}}>Pay {fmt(card.paydown)}</div><div style={{fontSize:9,color:C.gray400}}>→ below 30%</div></div>
                  </div>
                ))}
                <div style={{textAlign:"right",fontSize:13,fontWeight:700,color:C.navy,background:C.goldLight,border:`1px solid ${C.goldBorder}`,padding:"8px 12px",borderRadius:8}}>Total Paydown Needed: {fmt(acc.totalPaydown)}</div>
              </div>
            )}
            {acc.id==="disputeNegatives"&&acc.items?.length>0&&(
              <div>
                <div style={{fontSize:12,fontWeight:700,color:C.gray700,marginBottom:6}}>{acc.count} Negative Item{acc.count!==1?"s":""} to Dispute:</div>
                {acc.items.slice(0,7).map((item,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:C.redLight,borderRadius:8,marginBottom:5}}>
                    <AlertTriangle size={12} color={C.red} style={{flexShrink:0}}/>
                    <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:C.gray800}}>{item.creditor}</div><div style={{fontSize:11,color:C.gray500}}>{item.type} • {item.date}</div></div>
                    {item.balance?<div style={{fontSize:12,fontWeight:700,color:C.red,flexShrink:0}}>{fmt(item.balance)}</div>:null}
                  </div>
                ))}
                {acc.items.length>7&&<div style={{fontSize:12,color:C.gray500,textAlign:"center",marginTop:4}}>+{acc.items.length-7} additional items</div>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── EXPLAINER CARD ───────────────────────────────────────────────────────────
function ExplainerCard({ isForeclosure }) {
  const url      = isForeclosure ? FORECLOSURE_VIDEO_URL : CHECKOUT_VIDEO_URL;
  const bg       = isForeclosure ? "linear-gradient(135deg, #7F1D1D 0%, #991B1B 100%)" : `linear-gradient(135deg, ${C.navy} 0%, ${C.navyMid} 100%)`;
  const accent   = isForeclosure ? "#FCA5A5" : C.gold;
  const accentLight = isForeclosure ? "rgba(252,165,165,0.15)" : "rgba(200,146,30,0.15)";
  const accentBorder= isForeclosure ? "rgba(252,165,165,0.35)" : `${C.gold}55`;
  const heading  = isForeclosure ? "🎬  Watch: Your Foreclosure Bailout Plan Explained" : "🎬  Watch: How Get House Ready Works";
  const subtext  = isForeclosure ? "See exactly how we stall the foreclosure timeline, locate county & state assistance funds, and rebuild your credit simultaneously." : "In under 5 minutes, discover the exact 4-step process we use to move clients from a struggling score to mortgage-ready.";
  const btnLabel = isForeclosure ? "Watch the Foreclosure Bailout Video" : "Watch the Credit Analysis Video";
  return (
    <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:isForeclosure?"2px solid #991B1B40":`1px solid ${C.gray200}`}}>
      <div style={{fontSize:11,fontWeight:800,letterSpacing:"1px",marginBottom:4,color:isForeclosure?C.red:C.gold}}>{isForeclosure?"WATCH: FORECLOSURE BAILOUT EXPLAINED":"WATCH BEFORE YOU CHECKOUT"}</div>
      <div style={{fontSize:12,color:C.gray600,marginBottom:12}}>{isForeclosure?"Understand exactly how we stop the clock, find your options, and fight for your home.":"See exactly how Get House Ready works and what happens the moment you enroll."}</div>
      <a href={url} target="_blank" rel="noopener noreferrer"
        style={{display:"block",textDecoration:"none",borderRadius:14,overflow:"hidden",boxShadow:"0 4px 20px rgba(0,0,0,0.18)",transition:"transform 0.2s,box-shadow 0.2s"}}
        onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.01)";e.currentTarget.style.boxShadow="0 8px 30px rgba(0,0,0,0.26)"}}
        onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 4px 20px rgba(0,0,0,0.18)"}}>
        <div style={{background:bg,padding:"36px 28px",textAlign:"center",position:"relative",minHeight:200,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14}}>
          <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:180,height:180,borderRadius:"50%",border:`1px solid ${accentBorder}`,pointerEvents:"none"}}/>
          <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",width:240,height:240,borderRadius:"50%",border:`1px solid ${accentBorder}50`,pointerEvents:"none"}}/>
          <div style={{width:70,height:70,borderRadius:"50%",background:accentLight,border:`3px solid ${accent}`,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",zIndex:1,flexShrink:0}}>
            <Play size={30} color={accent} fill={accent} style={{marginLeft:4}}/>
          </div>
          <div style={{position:"relative",zIndex:1}}>
            <div style={{fontSize:15,fontWeight:900,color:C.white,marginBottom:6,lineHeight:1.3}}>{heading}</div>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.72)",lineHeight:1.6,maxWidth:420,margin:"0 auto"}}>{subtext}</div>
          </div>
          <div style={{background:accent,color:C.navy,fontWeight:800,fontSize:13,padding:"10px 24px",borderRadius:30,display:"inline-flex",alignItems:"center",gap:7,position:"relative",zIndex:1}}>{btnLabel} <ExternalLink size={13}/></div>
        </div>
        <div style={{background:isForeclosure?"#1C0A0A":"#080F1E",padding:"10px 18px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.45)"}}>gethouseready.com</div>
          <div style={{fontSize:11,color:accent,fontWeight:700,display:"flex",alignItems:"center",gap:5}}>Opens in new tab <ExternalLink size={10}/></div>
        </div>
      </a>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  // ── Core state ──────────────────────────────────────────────────────────────
  const [screen,        setScreen]        = useState("upload");
  const [analysis,      setAnalysis]      = useState(null);
  const [error,         setError]         = useState(null);
  const [dragging,      setDragging]      = useState(false);
  const [pkg,           setPkg]           = useState(null);
  const [addons,        setAddons]        = useState(new Set());
  const [loadStep,      setLoadStep]      = useState(0);
  const [downloadToast, setDownloadToast] = useState(false);

  // ── Account creation ────────────────────────────────────────────────────────
  const [acctEmail,     setAcctEmail]     = useState("");
  const [acctPin,       setAcctPin]       = useState("");
  const [acctPinConf,   setAcctPinConf]   = useState("");
  const [acctError,     setAcctError]     = useState("");
  const [acctLoading,   setAcctLoading]   = useState(false);
  const [fallbackCode,  setFallbackCode]  = useState(""); // shown when EmailJS not configured

  // ── Email verification ──────────────────────────────────────────────────────
  const [verifyInput,   setVerifyInput]   = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError,   setVerifyError]   = useState("");

  // ── Login ───────────────────────────────────────────────────────────────────
  const [showLogin,     setShowLogin]     = useState(false);
  const [loginEmail,    setLoginEmail]    = useState("");
  const [loginPin,      setLoginPin]      = useState("");
  const [loginLoading,  setLoginLoading]  = useState(false);
  const [loginError,    setLoginError]    = useState("");

  // ── Forgot PIN ──────────────────────────────────────────────────────────────
  const [showForgot,    setShowForgot]    = useState(false);
  const [forgotEmail,   setForgotEmail]   = useState("");
  const [forgotCode,    setForgotCode]    = useState("");
  const [forgotNewPin,  setForgotNewPin]  = useState("");
  const [forgotStep,    setForgotStep]    = useState("email"); // email | code | done
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError,   setForgotError]   = useState("");
  const [forgotFallback,setForgotFallback]= useState("");

  const toggleAddon = id => setAddons(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n;});

  // ── PDF download ─────────────────────────────────────────────────────────────
  const handlePDFDownload = () => {
    const html = generatePDF(analysis, pkg, addons, PACKAGES, ADDONS);
    const safeName = (analysis?.clientName||"Client")
      .replace(/[^a-zA-Z0-9\s]/g,"").trim().replace(/\s+/g,"-").slice(0,40);
    try {
      const win = window.open("","_blank","width=960,height=760");
      if (win && !win.closed) {
        win.document.write(html); win.document.close(); win.focus();
        setTimeout(()=>{ try{win.print();}catch(_){} },600);
        return;
      }
    } catch(_) {}
    try {
      const blob = new Blob([html],{type:"text/html;charset=utf-8"});
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href=url; a.download=`GHR-Credit-Action-Plan-${safeName}.html`;
      a.style.display="none"; document.body.appendChild(a); a.click();
      document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(url),10000);
      setDownloadToast(true); setTimeout(()=>setDownloadToast(false),10000);
    } catch(e){ alert("Download failed. Please try a different browser."); }
  };

  // ── File analysis ─────────────────────────────────────────────────────────
  const handleFile = async (file) => {
    const validTypes=["application/pdf","image/jpeg","image/png","image/webp","text/plain"];
    if (!validTypes.includes(file.type)&&!file.name.endsWith(".txt")){ setError("Please upload a PDF, image, or text file."); return; }
    setScreen("analyzing"); setError(null); setLoadStep(0);
    let si=0;
    const iv=setInterval(()=>{si=Math.min(si+1,LOAD_STEPS.length-1);setLoadStep(si);},2000);
    try {
      let content;
      if (file.type==="text/plain"||file.name.endsWith(".txt")){
        const text=await readText(file);
        content=[{type:"text",text:`Please analyze this credit report:\n\n${text}`}];
      } else if (file.type.startsWith("image/")){
        const b64=await fileToBase64(file);
        const mt=file.type==="image/jpg"?"image/jpeg":file.type;
        content=[{type:"image",source:{type:"base64",media_type:mt,data:b64}},{type:"text",text:"Analyze this credit report image."}];
      } else {
        const b64=await fileToBase64(file);
        content=[{type:"document",source:{type:"base64",media_type:"application/pdf",data:b64}},{type:"text",text:"Analyze this credit report PDF."}];
      }
      // NOTE: in the Claude.ai Artifact version this called api.anthropic.com directly
      // (Claude.ai injects the API key for you). Outside Claude.ai there is no key
      // available in the browser, so this now calls our own Netlify Function, which
      // holds the real ANTHROPIC_API_KEY server-side and forwards the request.
      const res=await fetch("/.netlify/functions/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({system:SYSTEM_PROMPT,messages:[{role:"user",content}]})});
      clearInterval(iv);
      const data=await res.json();
      if (data.error) throw new Error(data.error.message);
      if (data.stop_reason==="max_tokens") throw new Error("The report has too many accounts for one pass. Please try a single-bureau or text version.");
      const raw=data.content?.find(b=>b.type==="text")?.text||"";
      const parsed=(()=>{
        let text=raw.replace(/```json\s*/gi,"").replace(/```\s*/g,"").trim();
        const first=text.indexOf("{"),last=text.lastIndexOf("}");
        if (first>=0&&last>first) text=text.slice(first,last+1);
        try{return JSON.parse(text);}catch(_){}
        try{return JSON.parse(text.replace(/[\u0000-\u001F\u007F]/g,ch=>({"\n":"\\n","\r":"\\r","\t":"\\t"}[ch]??"")));}catch(_){}
        try{
          let out="",inS=false,esc=false,i=0;
          while(i<text.length){
            const c=text[i];
            if(!inS){out+=c;if(c==='"')inS=true;i++;continue;}
            if(esc){esc=false;if('"\\\/bfnrt'.includes(c)){out+=c;}else if(c==='u'&&/[0-9a-fA-F]{4}/.test(text.slice(i+1,i+5))){out+=c+text.slice(i+1,i+5);i+=4;}i++;continue;}
            if(c==='\\'){esc=true;out+='\\';i++;continue;}
            if(c==='\n'){out+='\\n';i++;continue;}
            if(c==='\r'){out+='\\r';i++;continue;}
            if(c==='\t'){out+='\\t';i++;continue;}
            if(c==='"'){const ahead=text.slice(i+1).replace(/^[ \t\r\n]*/,"");if(!ahead||/^[:\,\}\]]/.test(ahead)){inS=false;out+='"';}else{out+='\\"';}i++;continue;}
            out+=c;i++;
          }
          return JSON.parse(out);
        }catch(_){}
        try{return JSON.parse(text.replace(/[^\x20-\x7E\u00A0-\uFFFF]/g,""));}catch(_){}
        const preview=raw.slice(0,300).replace(/\n/g," ");
        throw new Error(`Parsing failed. Preview: "${preview}"`);
      })();
      setAnalysis(parsed);
      setPkg(parsed.package||"ultimate");
      const auto=new Set();
      if(parsed.studentLoans?.detected&&parsed.studentLoans?.consolidate)auto.add("studentLoan");
      if(parsed.chexSystems)auto.add("chexSystems");
      if(parsed.evictions)auto.add("eviction");
      setAddons(auto);
      // ── Route to account creation BEFORE showing report ──
      setScreen("createAccount");
    } catch(err){
      clearInterval(iv);
      setError(err.message||"Analysis failed. Please try again.");
      setScreen("upload");
    }
  };

  // ── Create account (step 1 of 2 — sends verification email) ─────────────────
  const handleCreateAccount = async () => {
    setAcctError("");
    if (!acctEmail||!acctEmail.includes("@")){setAcctError("Please enter a valid email address.");return;}
    if (acctPin.length<4){setAcctError("PIN must be at least 4 digits.");return;}
    if (acctPin!==acctPinConf){setAcctError("PINs do not match. Please re-enter.");return;}
    setAcctLoading(true);
    try {
      // Check if account already exists
      try{
        const existing=await window.storage.get(acctKey(acctEmail),true);
        if(existing?.value){setAcctError("An account with this email already exists. Please login instead.");setAcctLoading(false);return;}
      }catch(_){}
      // Generate verification code and store pending data
      const code=gen6();
      const payload={
        code, expires:Date.now()+15*60*1000,
        pin:acctPin, analysis, pkg, addons:[...addons],
      };
      await window.storage.set(tmpKey(acctEmail),JSON.stringify(payload),true);
      // Send email
      const result=await sendEmail(acctEmail,analysis?.clientName||acctEmail,code,"verification");
      if(result.fallback){setFallbackCode(code);}
      setScreen("verifyEmail");
    } catch(e){
      setAcctError("Something went wrong. Please try again.");
    }
    setAcctLoading(false);
  };

  // ── Verify email code (step 2 of 2 — finalises account) ─────────────────────
  const handleVerify = async () => {
    setVerifyError("");
    if(verifyInput.length!==6){setVerifyError("Please enter the full 6-digit code.");return;}
    setVerifyLoading(true);
    try{
      const stored=await window.storage.get(tmpKey(acctEmail),true);
      if(!stored?.value)throw new Error("Code expired. Please go back and try again.");
      const data=JSON.parse(stored.value);
      if(Date.now()>data.expires)throw new Error("Code expired (15 min limit). Please go back and request a new one.");
      if(verifyInput.trim()!==data.code)throw new Error("Incorrect code. Please check the email and try again.");
      // Save permanent account
      await window.storage.set(acctKey(acctEmail),JSON.stringify({
        pin:data.pin, analysis:data.analysis, pkg:data.pkg,
        addons:data.addons, savedAt:new Date().toISOString(),
      }),true);
      // Clean up temp record
      try{await window.storage.delete(tmpKey(acctEmail),true);}catch(_){}
      // Set analysis state and show report
      setPkg(data.pkg); setAddons(new Set(data.addons));
      setFallbackCode(""); setScreen("report");
    }catch(e){setVerifyError(e.message||"Verification failed.");}
    setVerifyLoading(false);
  };

  // ── Resend verification code ─────────────────────────────────────────────────
  const handleResend = async () => {
    setVerifyError("");
    try{
      const stored=await window.storage.get(tmpKey(acctEmail),true);
      if(!stored?.value)throw new Error("Session expired. Please go back and start again.");
      const data=JSON.parse(stored.value);
      const code=gen6();
      data.code=code; data.expires=Date.now()+15*60*1000;
      await window.storage.set(tmpKey(acctEmail),JSON.stringify(data),true);
      const result=await sendEmail(acctEmail,analysis?.clientName||acctEmail,code,"verification");
      if(result.fallback)setFallbackCode(code);
      setVerifyInput(""); setVerifyError("New code sent!");
    }catch(e){setVerifyError(e.message);}
  };

  // ── Login (returning client) ─────────────────────────────────────────────────
  const handleLogin = async () => {
    if(!loginEmail||loginPin.length<4)return;
    setLoginLoading(true); setLoginError("");
    try{
      const stored=await window.storage.get(acctKey(loginEmail),true);
      if(!stored?.value)throw new Error("No account found for this email. Please check your details or complete a new analysis.");
      const data=JSON.parse(stored.value);
      if(data.pin!==loginPin)throw new Error("Incorrect PIN. Please try again or use Forgot PIN below.");
      setAnalysis(data.analysis); setPkg(data.pkg||data.analysis?.package||"ultimate");
      setAddons(new Set(data.addons||[])); setAcctEmail(loginEmail);
      setScreen("report");
    }catch(e){setLoginError(e.message);}
    setLoginLoading(false);
  };

  // ── Forgot PIN — step 1: send reset code ─────────────────────────────────────
  const handleForgotSend = async () => {
    if(!forgotEmail||!forgotEmail.includes("@")){setForgotError("Please enter your email address.");return;}
    setForgotLoading(true); setForgotError("");
    try{
      const stored=await window.storage.get(acctKey(forgotEmail),true);
      if(!stored?.value)throw new Error("No account found for that email address.");
      const code=gen6();
      await window.storage.set(tmpKey(forgotEmail),JSON.stringify({
        code, expires:Date.now()+15*60*1000, isReset:true,
      }),true);
      const result=await sendEmail(forgotEmail,forgotEmail,code,"pin_reset");
      if(result.fallback)setForgotFallback(code);
      setForgotStep("code");
    }catch(e){setForgotError(e.message);}
    setForgotLoading(false);
  };

  // ── Forgot PIN — step 2: verify code + set new PIN ──────────────────────────
  const handleForgotReset = async () => {
    if(forgotCode.length!==6){setForgotError("Enter the 6-digit code.");return;}
    if(forgotNewPin.length<4){setForgotError("New PIN must be at least 4 digits.");return;}
    setForgotLoading(true); setForgotError("");
    try{
      const tmp=await window.storage.get(tmpKey(forgotEmail),true);
      if(!tmp?.value)throw new Error("Code expired. Please start again.");
      const td=JSON.parse(tmp.value);
      if(Date.now()>td.expires)throw new Error("Code expired. Please start again.");
      if(forgotCode.trim()!==td.code)throw new Error("Incorrect code. Please try again.");
      // Update account with new PIN
      const acc=await window.storage.get(acctKey(forgotEmail),true);
      const ad=JSON.parse(acc.value);
      ad.pin=forgotNewPin;
      await window.storage.set(acctKey(forgotEmail),JSON.stringify(ad),true);
      try{await window.storage.delete(tmpKey(forgotEmail),true);}catch(_){}
      setForgotStep("done"); setForgotFallback("");
    }catch(e){setForgotError(e.message);}
    setForgotLoading(false);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  //  ANALYZING SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen==="analyzing") return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{textAlign:"center",color:C.white,maxWidth:380}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:30}}><Logo light/></div>
        <div style={{width:64,height:64,borderRadius:"50%",border:`3px solid ${C.gold}`,borderTopColor:"transparent",animation:"spin 1s linear infinite",margin:"0 auto 22px"}}/>
        <div style={{fontSize:21,fontWeight:700,marginBottom:6}}>Analyzing Your Credit Report</div>
        <div style={{fontSize:13,color:"#94A3B8",marginBottom:30}}>Building your personalized action plan...</div>
        <div style={{textAlign:"left",maxWidth:310,margin:"0 auto"}}>
          {LOAD_STEPS.map((s,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10,opacity:i<=loadStep?1:0.28,transition:"opacity 0.5s"}}>
              <div style={{width:20,height:20,borderRadius:"50%",background:i<loadStep?C.green:i===loadStep?C.gold:"rgba(255,255,255,0.1)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"background 0.5s"}}>
                {i<loadStep?<CheckCircle size={12} color={C.white}/>:<div style={{width:6,height:6,borderRadius:"50%",background:i===loadStep?C.navy:"transparent"}}/>}
              </div>
              <span style={{fontSize:13}}>{s}</span>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  //  CREATE ACCOUNT SCREEN  (required before viewing the report)
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen==="createAccount") return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,display:"flex",alignItems:"center",justifyContent:"center",padding:"24px 16px"}}>
      <div style={{width:"100%",maxWidth:480}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:22}}><Logo light/></div>

        {/* Success badge */}
        <div style={{background:C.greenLight,border:`1px solid ${C.green}30`,borderRadius:12,padding:"10px 16px",marginBottom:18,display:"flex",alignItems:"center",gap:10}}>
          <CheckCircle size={18} color={C.green} style={{flexShrink:0}}/>
          <div style={{fontSize:13,color:C.green,fontWeight:700}}>
            Your credit analysis is complete — create a free account to view your results.
          </div>
        </div>

        <div style={{background:C.white,borderRadius:20,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.35)"}}>
          {/* Header */}
          <div style={{background:C.navy,padding:"18px 24px",textAlign:"center",borderBottom:`3px solid ${C.gold}`}}>
            <div style={{display:"flex",justifyContent:"center",marginBottom:8}}>
              <div style={{background:C.gold,borderRadius:"50%",width:46,height:46,display:"flex",alignItems:"center",justifyContent:"center"}}>
                <Lock size={22} color={C.navy}/>
              </div>
            </div>
            <div style={{color:C.white,fontSize:18,fontWeight:800,marginBottom:3}}>Create Your Free Account</div>
            <div style={{color:"#94A3B8",fontSize:12}}>Access your report now and return anytime — no new fee required.</div>
          </div>

          <div style={{padding:"22px 24px"}}>
            {/* Benefits */}
            <div style={{background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:12,padding:"12px 16px",marginBottom:18}}>
              <div style={{fontSize:11,fontWeight:800,color:C.amber,marginBottom:8,letterSpacing:"0.5px"}}>YOUR ACCOUNT INCLUDES</div>
              {["Instant access to your full Credit Action Plan","Return anytime with email + PIN — no repayment","Your 4-step plan, scores & package saved forever","Secure PIN reset via email if you ever forget it"].map((item,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                  <CheckCircle size={12} color={C.green}/>
                  <span style={{fontSize:12,color:C.gray700}}>{item}</span>
                </div>
              ))}
            </div>

            {/* Form */}
            <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:14}}>
              <input type="email" placeholder="Email address"
                value={acctEmail} onChange={e=>setAcctEmail(e.target.value)}
                style={{border:`1px solid ${C.gray200}`,borderRadius:9,padding:"12px 14px",fontSize:14,outline:"none",fontFamily:"system-ui",color:C.gray800}}/>
              <div style={{display:"flex",gap:8}}>
                <input type="number" placeholder="Create a PIN (4–6 digits)"
                  value={acctPin} onChange={e=>setAcctPin(e.target.value.replace(/\D/g,"").slice(0,6))}
                  style={{flex:1,border:`1px solid ${C.gray200}`,borderRadius:9,padding:"12px 14px",fontSize:14,outline:"none",fontFamily:"system-ui",color:C.gray800}}/>
                <input type="number" placeholder="Confirm PIN"
                  value={acctPinConf} onChange={e=>setAcctPinConf(e.target.value.replace(/\D/g,"").slice(0,6))}
                  style={{flex:1,border:`1px solid ${acctPin&&acctPinConf&&acctPin!==acctPinConf?C.red:C.gray200}`,borderRadius:9,padding:"12px 14px",fontSize:14,outline:"none",fontFamily:"system-ui",color:C.gray800}}/>
              </div>
            </div>

            {acctError&&<div style={{background:C.redLight,border:`1px solid ${C.red}20`,borderRadius:8,padding:"9px 12px",fontSize:12,color:C.red,marginBottom:12,display:"flex",gap:7,alignItems:"flex-start"}}><AlertTriangle size={13} style={{flexShrink:0,marginTop:1}}/>{acctError}</div>}

            <button onClick={handleCreateAccount}
              disabled={!acctEmail||acctPin.length<4||acctPin!==acctPinConf||acctLoading}
              style={{width:"100%",background:(!acctEmail||acctPin.length<4||acctPin!==acctPinConf)?C.gray200:C.navy,color:(!acctEmail||acctPin.length<4||acctPin!==acctPinConf)?C.gray400:C.gold,border:"none",borderRadius:10,padding:"14px 0",fontSize:15,fontWeight:900,cursor:(!acctEmail||acctPin.length<4||acctPin!==acctPinConf)?"not-allowed":"pointer",transition:"all 0.2s"}}>
              {acctLoading?"Sending verification email…":"Create Account & View My Analysis →"}
            </button>

            <div style={{marginTop:12,textAlign:"center",fontSize:12,color:C.gray500}}>
              Already have an account?{" "}
              <span onClick={()=>{setScreen("upload");setShowLogin(true);}} style={{color:C.navyLight,fontWeight:700,cursor:"pointer",textDecoration:"underline"}}>Login here</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  //  VERIFY EMAIL SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen==="verifyEmail") return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,display:"flex",alignItems:"center",justifyContent:"center",padding:"24px 16px"}}>
      <div style={{width:"100%",maxWidth:440}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:22}}><Logo light/></div>
        <div style={{background:C.white,borderRadius:20,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.35)"}}>
          <div style={{background:C.navy,padding:"20px 24px",textAlign:"center",borderBottom:`3px solid ${C.gold}`}}>
            <div style={{display:"flex",justifyContent:"center",marginBottom:8}}>
              <div style={{background:C.gold,borderRadius:"50%",width:48,height:48,display:"flex",alignItems:"center",justifyContent:"center"}}>
                <Mail size={22} color={C.navy}/>
              </div>
            </div>
            <div style={{color:C.white,fontSize:18,fontWeight:800,marginBottom:4}}>Check Your Email</div>
            <div style={{color:"#94A3B8",fontSize:12}}>We sent a 6-digit code to</div>
            <div style={{color:C.gold,fontSize:14,fontWeight:700,marginTop:2}}>{acctEmail}</div>
          </div>

          <div style={{padding:"24px"}}>
            {/* Dev fallback */}
            {fallbackCode&&(
              <div style={{background:"#FFF3CD",border:"1px solid #FFC107",borderRadius:10,padding:"12px 16px",marginBottom:16,textAlign:"center"}}>
                <div style={{fontSize:11,fontWeight:700,color:"#856404",marginBottom:4}}>⚠ EmailJS not configured — your code is:</div>
                <div style={{fontSize:32,fontWeight:900,color:"#856404",letterSpacing:"6px"}}>{fallbackCode}</div>
                <div style={{fontSize:10,color:"#856404",marginTop:4}}>Configure EmailJS credentials to send real emails.</div>
              </div>
            )}

            <div style={{fontSize:13,color:C.gray600,lineHeight:1.6,marginBottom:16,textAlign:"center"}}>
              Enter the code below to verify your email and unlock your Credit Action Plan.
              The code expires in <strong>15 minutes</strong>.
            </div>

            <input
              type="number" placeholder="Enter 6-digit code"
              value={verifyInput}
              onChange={e=>setVerifyInput(e.target.value.replace(/\D/g,"").slice(0,6))}
              style={{width:"100%",border:`2px solid ${verifyError?C.red:C.gray200}`,borderRadius:10,padding:"14px",fontSize:24,fontWeight:700,textAlign:"center",letterSpacing:"8px",outline:"none",fontFamily:"monospace",boxSizing:"border-box",color:C.navy,marginBottom:10}}/>

            {verifyError&&<div style={{fontSize:12,color:verifyError==="New code sent!"?C.green:C.red,marginBottom:10,display:"flex",alignItems:"center",gap:6,justifyContent:"center"}}>
              {verifyError==="New code sent!"?<CheckCircle size={13}/>:<AlertTriangle size={13}/>}{verifyError}
            </div>}

            <button onClick={handleVerify}
              disabled={verifyInput.length!==6||verifyLoading}
              style={{width:"100%",background:verifyInput.length===6?C.navy:C.gray200,color:verifyInput.length===6?C.gold:C.gray400,border:"none",borderRadius:10,padding:"14px 0",fontSize:15,fontWeight:900,cursor:verifyInput.length===6?"pointer":"not-allowed",marginBottom:12,transition:"all 0.2s"}}>
              {verifyLoading?"Verifying…":"Verify & View My Credit Action Plan →"}
            </button>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12,color:C.gray500}}>
              <span>Didn't receive it?{" "}
                <span onClick={handleResend} style={{color:C.navyLight,fontWeight:700,cursor:"pointer",textDecoration:"underline"}}>Resend code</span>
              </span>
              <span onClick={()=>{setScreen("createAccount");setVerifyInput("");setVerifyError("");}}
                style={{color:C.gray400,cursor:"pointer",textDecoration:"underline"}}>← Go back</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ─── REPORT SCREEN ─────────────────────────────────────────────────────────
  if (screen==="report"&&analysis) {
    const a         = analysis;
    const basePkg   = PACKAGES.find(p=>p.id===pkg);
    const basePrice = basePkg?basePkg.price-99:0;
    const addonTotal= addons.size*499;
    const total     = basePrice+addonTotal;
    const impactMin = (a.accelerators||[]).filter(x=>x.applicable).reduce((s,x)=>s+(x.impactMin||0),0);
    const impactMax = (a.accelerators||[]).filter(x=>x.applicable).reduce((s,x)=>s+(x.impactMax||0),0);
    return (
      <div style={{background:C.bg,minHeight:"100vh",fontFamily:"system-ui,-apple-system,sans-serif"}}>

        {/* Header */}
        <div style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
          <Logo light/>
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
            {/* ── DOWNLOAD PDF BUTTON ── */}
            <button
              onClick={handlePDFDownload}
              style={{display:"flex",alignItems:"center",gap:7,background:C.gold,color:C.navy,border:"none",borderRadius:9,padding:"9px 16px",fontSize:12,fontWeight:800,cursor:"pointer",flexShrink:0}}
            >
              <Download size={14}/> Download PDF
            </button>
            <div style={{textAlign:"right",color:C.white}}>
              <div style={{fontSize:11,color:"#94A3B8"}}>Credit Action Plan Report</div>
              <div style={{fontSize:14,fontWeight:700}}>{a.clientName}</div>
              <div style={{fontSize:11,color:"#94A3B8"}}>{new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}</div>
            </div>
          </div>
        </div>

        <div style={{maxWidth:760,margin:"0 auto",padding:"18px 14px"}}>

          {/* ── PDF READY BANNER ── */}
          <div style={{
            background:`linear-gradient(135deg, ${C.gold}, #A87418)`,
            borderRadius:14, padding:"14px 18px", marginBottom:14,
            display:"flex", alignItems:"center", justifyContent:"space-between",
            flexWrap:"wrap", gap:12,
            boxShadow:`0 4px 18px ${C.gold}55`
          }}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:38,height:38,borderRadius:"50%",background:"rgba(255,255,255,0.2)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                <CheckCircle size={20} color={C.navy} strokeWidth={2.5}/>
              </div>
              <div>
                <div style={{fontSize:14,fontWeight:900,color:C.navy,lineHeight:1.2}}>Your Credit Action Plan is Ready!</div>
                <div style={{fontSize:11,color:"rgba(11,29,62,0.75)",marginTop:2}}>Download your personalized PDF — save it, share it, or bring it to your consultation.</div>
              </div>
            </div>
            <button
              onClick={handlePDFDownload}
              style={{display:"flex",alignItems:"center",gap:8,background:C.navy,color:C.gold,border:"none",borderRadius:10,padding:"11px 20px",fontSize:13,fontWeight:900,cursor:"pointer",flexShrink:0,boxShadow:"0 2px 10px rgba(0,0,0,0.25)",whiteSpace:"nowrap"}}
              onMouseEnter={e=>e.currentTarget.style.transform="scale(1.04)"}
              onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
            >
              <Download size={15}/> Download PDF Report
            </button>
          </div>

          {/* Scores */}
          <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`1px solid ${C.gray200}`}}>
            <div style={{fontSize:11,fontWeight:800,color:C.gold,letterSpacing:"1px",marginBottom:14}}>CREDIT SCORE SUMMARY</div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:22,flexWrap:"wrap",marginBottom:16}}>
              <ScoreCircle score={a.scores?.eq} bureau="Equifax"/>
              <ScoreCircle score={a.scores?.tu} bureau="TransUnion"/>
              <ScoreCircle score={a.scores?.ex} bureau="Experian"/>
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {[{label:"Middle Score",val:a.middle||"—",color:sc(a.middle),bg:C.gray100},{label:"Target Score",val:a.target||"—",color:C.green,bg:C.greenLight},{label:"Est. Timeline",val:"90 days",color:C.amber,bg:C.amberLight,small:true}].map((item,i)=>(
                <div key={i} style={{flex:"1 1 100px",background:item.bg,borderRadius:10,padding:"10px 14px",textAlign:"center"}}>
                  <div style={{fontSize:10,color:item.color,fontWeight:700,textTransform:"uppercase",marginBottom:3}}>{item.label}</div>
                  <div style={{fontSize:item.small?16:26,fontWeight:900,color:item.color}}>{item.val}</div>
                </div>
              ))}
            </div>
            {a.findings?.length>0&&(
              <div style={{marginTop:14,paddingTop:14,borderTop:`1px solid ${C.gray200}`}}>
                <div style={{fontSize:11,fontWeight:700,color:C.gray600,marginBottom:7}}>KEY FINDINGS</div>
                {a.findings.map((f,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"flex-start",gap:7,marginBottom:5}}>
                    <AlertTriangle size={12} color={C.amber} style={{marginTop:2,flexShrink:0}}/>
                    <span style={{fontSize:12,color:C.gray700,lineHeight:1.5}}>{f}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Message */}
          {a.message&&(
            <div style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,borderRadius:14,padding:"14px 18px",marginBottom:14,display:"flex",gap:12,alignItems:"flex-start"}}>
              <div style={{background:C.gold,borderRadius:8,padding:6,flexShrink:0}}><Star size={15} color={C.navy}/></div>
              <div><div style={{fontSize:11,fontWeight:700,color:C.gold,marginBottom:3}}>YOUR PATH TO HOMEOWNERSHIP</div><div style={{fontSize:13,color:C.white,lineHeight:1.65}}>{a.message}</div></div>
            </div>
          )}

          {/* Accelerators */}
          <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`1px solid ${C.gray200}`}}>
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:8}}>
              <div><div style={{fontSize:11,fontWeight:800,color:C.gold,letterSpacing:"1px"}}>YOUR 4-STEP ACCELERATION PLAN</div><div style={{fontSize:12,color:C.gray600,marginTop:2}}>Follow in this exact order for maximum score increase</div></div>
              <div style={{background:C.greenLight,border:`2px solid ${C.green}25`,borderRadius:10,padding:"8px 14px",textAlign:"center",flexShrink:0}}>
                <div style={{fontSize:21,fontWeight:900,color:C.green}}>+{impactMin}–{impactMax}</div>
                <div style={{fontSize:9,color:C.green,fontWeight:700}}>POTENTIAL POINTS</div>
              </div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              {(a.accelerators||[]).map((acc,i)=><AcceleratorCard key={acc.id} acc={acc} step={i}/>)}
            </div>
            <div style={{marginTop:12,fontSize:10,color:C.gray400,textAlign:"center",fontStyle:"italic"}}>* Estimates based on typical results. Individual results vary based on credit profile and compliance with the plan.</div>
          </div>

          {/* Student Loans */}
          {a.studentLoans?.detected&&(
            <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`2px solid ${C.purple}20`}}>
              <div style={{fontSize:11,fontWeight:800,color:C.purple,letterSpacing:"1px",marginBottom:12}}>🎓 STUDENT LOAN STRATEGY DETECTED</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:10}}>
                {a.studentLoans.balance&&<div style={{flex:"1 1 100px",background:C.purpleLight,borderRadius:10,padding:"10px 14px",textAlign:"center"}}><div style={{fontSize:10,color:C.purple,fontWeight:700}}>TOTAL BALANCE</div><div style={{fontSize:20,fontWeight:800,color:"#6D28D9"}}>{fmt(a.studentLoans.balance)}</div></div>}
                {a.studentLoans.payment&&<div style={{flex:"1 1 100px",background:C.redLight,borderRadius:10,padding:"10px 14px",textAlign:"center"}}><div style={{fontSize:10,color:C.red,fontWeight:700}}>CURRENT PAYMENT</div><div style={{fontSize:20,fontWeight:800,color:C.red}}>{fmt(a.studentLoans.payment)}/mo</div></div>}
                {a.studentLoans.newPayment&&<div style={{flex:"1 1 100px",background:C.greenLight,borderRadius:10,padding:"10px 14px",textAlign:"center"}}><div style={{fontSize:10,color:C.green,fontWeight:700}}>WITH IDR PLAN</div><div style={{fontSize:20,fontWeight:800,color:C.green}}>{fmt(a.studentLoans.newPayment)}/mo</div></div>}
              </div>
              {a.studentLoans.savings&&<div style={{background:C.purpleLight,border:`1px solid ${C.purple}25`,borderRadius:10,padding:"10px 14px",fontSize:14,fontWeight:700,color:"#6D28D9",textAlign:"center",marginBottom:8}}>💰 Potential Monthly Savings with IDR: {fmt(a.studentLoans.savings)}</div>}
              <div style={{fontSize:12,color:C.gray600,lineHeight:1.5}}>Reducing your student loan payment improves your debt-to-income ratio, directly increasing the loan amount you qualify for.</div>
            </div>
          )}

          {/* Foreclosure */}
          {a.foreclosure?.detected&&(
            <div style={{background:"linear-gradient(135deg,#7F1D1D,#991B1B)",borderRadius:16,padding:"20px 22px",marginBottom:14,boxShadow:"0 4px 20px rgba(127,29,29,0.35)"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                <div style={{fontSize:28}}>🚨</div>
                <div><div style={{fontSize:12,fontWeight:900,color:"#FCA5A5",letterSpacing:"1px"}}>FORECLOSURE BAILOUT STRATEGY DETECTED</div>
                <div style={{fontSize:13,color:"rgba(255,255,255,0.8)",marginTop:2}}>{a.foreclosure.stage==="active-foreclosure"?"Active foreclosure — time-sensitive action required":a.foreclosure.stage==="pre-foreclosure"?"Pre-foreclosure notice detected — act now to protect your home":"Foreclosure indicators found — let's build your bailout plan"}</div></div>
                {a.foreclosure.urgency==="high"&&<div style={{marginLeft:"auto",background:C.red,color:C.white,fontSize:10,fontWeight:900,padding:"5px 10px",borderRadius:20,flexShrink:0}}>HIGH URGENCY</div>}
              </div>
              <div style={{fontSize:13,color:"rgba(255,255,255,0.9)",lineHeight:1.7,marginBottom:14}}>Foreclosure is a <strong style={{color:C.white}}>process — not a final outcome.</strong> We have a specific playbook to slow that process down, protect your rights, and open doors you may not know exist.</div>
              {a.foreclosure.creditor&&<div style={{background:"rgba(0,0,0,0.25)",borderRadius:9,padding:"10px 14px",marginBottom:10,fontSize:12,color:"#FCA5A5"}}><strong style={{color:C.white}}>Mortgage Servicer Detected:</strong> {a.foreclosure.creditor}{a.foreclosure.daysDelinquent?` • ${a.foreclosure.daysDelinquent} days delinquent`:""}</div>}
              {a.foreclosure.countyStateNote&&<div style={{background:"rgba(255,255,255,0.1)",border:"1px solid rgba(255,255,255,0.2)",borderRadius:9,padding:"10px 14px",fontSize:12,color:"rgba(255,255,255,0.9)",lineHeight:1.55}}>💡 <strong style={{color:C.white}}>Assistance Funds:</strong> {a.foreclosure.countyStateNote}</div>}
            </div>
          )}

          {/* Guarantee */}
          <div style={{background:`linear-gradient(135deg,${C.green},#14532D)`,borderRadius:16,padding:"20px 22px",marginBottom:14,textAlign:"center"}}>
            <Award size={30} color={C.white} style={{margin:"0 auto 8px"}}/>
            <div style={{fontSize:18,fontWeight:900,color:C.white,marginBottom:6}}>OUR SCORE IMPROVEMENT GUARANTEE</div>
            <div style={{fontSize:13,color:"#BBF7D0",lineHeight:1.65,maxWidth:480,margin:"0 auto 10px"}}>Follow our 4-step plan in the recommended order and <strong style={{color:C.white}}>we GUARANTEE your credit score will increase.</strong></div>
            <div style={{display:"inline-block",background:"rgba(255,255,255,0.12)",borderRadius:8,padding:"6px 14px",fontSize:11,color:"#86EFAC"}}>*Applies when all recommended services are followed as prescribed and in order</div>
          </div>

          {/* Packages */}
          <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`1px solid ${C.gray200}`}}>
            <div style={{fontSize:11,fontWeight:800,color:C.gold,letterSpacing:"1px",marginBottom:5}}>CHOOSE YOUR PACKAGE</div>
            <div style={{fontSize:12,color:C.gray600,marginBottom:14}}>{a.packageReason}</div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
              {PACKAGES.map(p=>{
                const sel=pkg===p.id; const rec=a.package===p.id;
                return (
                  <div key={p.id} onClick={()=>setPkg(p.id)} style={{flex:"1 1 230px",borderRadius:14,overflow:"hidden",cursor:"pointer",border:`3px solid ${sel?p.color:C.gray200}`,boxShadow:sel?`0 4px 20px ${p.color}25`:"0 1px 4px rgba(0,0,0,0.04)",transform:sel?"scale(1.01)":"scale(1)",transition:"all 0.2s"}}>
                    <div style={{background:p.color,padding:"12px 16px",position:"relative"}}>
                      {rec&&<div style={{position:"absolute",top:9,right:11,background:p.badgeColor,color:C.white,fontSize:9,fontWeight:800,padding:"2px 7px",borderRadius:20}}>{p.badge}</div>}
                      <div style={{fontSize:15,fontWeight:800,color:C.white,marginBottom:3}}>{p.name}</div>
                      <div style={{display:"flex",alignItems:"baseline",gap:6}}><span style={{fontSize:28,fontWeight:900,color:C.gold}}>${(p.price-99).toLocaleString()}</span><span style={{fontSize:12,color:"rgba(255,255,255,0.4)",textDecoration:"line-through"}}>${p.price.toLocaleString()}</span></div>
                      <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",marginTop:1}}>after $99 analysis fee credit</div>
                    </div>
                    <div style={{padding:"12px 16px",background:sel?`${p.color}07`:C.white}}>
                      {p.features.map((f,i)=>(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:7,marginBottom:7}}>
                          {f.ok?<CheckCircle size={12} color={C.green}/>:<div style={{width:12,height:12,borderRadius:"50%",background:C.gray200,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,color:C.gray400,flexShrink:0}}>✕</div>}
                          <span style={{fontSize:12,color:f.ok?C.gray800:C.gray400,textDecoration:f.ok?"none":"line-through"}}>{f.text}</span>
                        </div>
                      ))}
                      <div style={{marginTop:8,padding:"8px 12px",background:sel?p.color:C.gray100,borderRadius:8,textAlign:"center",fontSize:13,fontWeight:700,color:sel?C.white:C.gray600,transition:"all 0.2s"}}>{sel?"✓ Selected":"Select This Package"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{background:C.gray100,borderRadius:12,padding:"12px 16px"}}>
              <div style={{fontSize:11,fontWeight:700,color:C.gray700,marginBottom:9}}>💳 FLEXIBLE PAYMENT OPTIONS</div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {[{label:"One-Time",desc:"Pay in full & save"},{label:"Klarna",desc:"Buy now, pay later"},{label:"AfterPay",desc:"4 interest-free payments"},{label:"Installments",desc:"50% now + 3 monthly"}].map((opt,i)=>(
                  <div key={i} style={{flex:"1 1 90px",background:C.white,borderRadius:8,padding:"8px 10px",textAlign:"center",border:`1px solid ${C.gray200}`}}>
                    <div style={{fontSize:12,fontWeight:700,color:C.navy}}>{opt.label}</div>
                    <div style={{fontSize:10,color:C.gray600,marginTop:2}}>{opt.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Add-Ons */}
          <div style={{background:C.white,borderRadius:16,padding:"18px 20px",marginBottom:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`1px solid ${C.gray200}`}}>
            <div style={{fontSize:11,fontWeight:800,color:C.gold,letterSpacing:"1px",marginBottom:5}}>À LA CARTE ADD-ONS</div>
            <div style={{fontSize:12,color:C.gray600,marginBottom:12}}>Tap to add targeted services. Items marked DETECTED were found in your credit report.</div>
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              {ADDONS.map(addon=>{
                const detected=(addon.id==="studentLoan"&&a.studentLoans?.detected)||(addon.id==="chexSystems"&&a.chexSystems)||(addon.id==="eviction"&&a.evictions);
                const sel=addons.has(addon.id);
                return (
                  <div key={addon.id} onClick={()=>toggleAddon(addon.id)} style={{border:`2px solid ${sel?C.navy:detected?`${C.gold}55`:C.gray200}`,borderRadius:12,padding:"12px 14px",cursor:"pointer",background:sel?`${C.navy}06`:detected?C.goldLight:C.white,transition:"all 0.2s",display:"flex",alignItems:"center",gap:12}}>
                    <div style={{fontSize:24,flexShrink:0}}>{addon.emoji}</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2,flexWrap:"wrap"}}>
                        <span style={{fontSize:13,fontWeight:700,color:C.gray800}}>{addon.name}</span>
                        {detected&&<span style={{background:C.gold,color:C.navy,fontSize:9,fontWeight:800,padding:"2px 6px",borderRadius:20,flexShrink:0}}>DETECTED</span>}
                      </div>
                      <div style={{fontSize:12,color:C.gray600,lineHeight:1.4}}>{addon.desc}</div>
                    </div>
                    <div style={{textAlign:"right",flexShrink:0}}>
                      <div style={{fontSize:16,fontWeight:800,color:C.navy}}>${addon.price}</div>
                      <div style={{width:22,height:22,borderRadius:"50%",border:`2px solid ${sel?C.navy:C.gray300}`,background:sel?C.navy:C.white,display:"flex",alignItems:"center",justifyContent:"center",marginTop:4,marginLeft:"auto",transition:"all 0.2s"}}>
                        {sel&&<CheckCircle size={11} color={C.white} strokeWidth={3}/>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Explainer Card */}
          <ExplainerCard isForeclosure={!!a.foreclosure?.detected}/>

          {/* ── PDF DOWNLOAD CARD ── */}
          <div style={{
            background:C.white, borderRadius:16, marginBottom:14,
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
            border:`2px solid ${C.gold}40`, overflow:"hidden"
          }}>
            {/* Card header strip */}
            <div style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,padding:"14px 20px",display:"flex",alignItems:"center",gap:10}}>
              <div style={{background:C.gold,borderRadius:8,padding:7,display:"flex",flexShrink:0}}>
                <Download size={16} color={C.navy}/>
              </div>
              <div>
                <div style={{fontSize:12,fontWeight:900,color:C.white,letterSpacing:"0.3px"}}>DOWNLOAD YOUR CREDIT ACTION PLAN REPORT</div>
                <div style={{fontSize:11,color:"#94A3B8",marginTop:1}}>Your complete personalized analysis — ready to save as a PDF</div>
              </div>
            </div>

            <div style={{padding:"18px 20px"}}>
              {/* What's in the PDF */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8,marginBottom:16}}>
                {[
                  {icon:"📊", text:"All 3 bureau scores with middle score & target"},
                  {icon:"🗺️", text:"Your complete 4-step acceleration plan"},
                  {icon:"🛡️", text:"Every negative item identified for dispute"},
                  {icon:"🏆", text:"Score improvement guarantee details"},
                  {icon:"📦", text:"Recommended package & investment summary"},
                  {icon:"✉️", text:"Ready to share with family or your lender"},
                ].map((item,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8,padding:"9px 11px",background:C.gray100,borderRadius:9}}>
                    <span style={{fontSize:15,flexShrink:0,lineHeight:1}}>{item.icon}</span>
                    <span style={{fontSize:11,color:C.gray700,lineHeight:1.45}}>{item.text}</span>
                  </div>
                ))}
              </div>

              {/* Big download button */}
              <button
                onClick={handlePDFDownload}
                style={{
                  width:"100%", display:"flex", alignItems:"center", justifyContent:"center", gap:10,
                  background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,
                  color:C.gold, border:"none", borderRadius:12,
                  padding:"16px 20px", fontSize:16, fontWeight:900,
                  cursor:"pointer", boxShadow:`0 4px 18px rgba(11,29,62,0.3)`,
                  transition:"all 0.2s", marginBottom:10,
                }}
                onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.01)";e.currentTarget.style.boxShadow="0 8px 28px rgba(11,29,62,0.4)";}}
                onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 4px 18px rgba(11,29,62,0.3)";}}
              >
                <Download size={20}/>
                Download My Credit Action Plan PDF
              </button>

              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,fontSize:11,color:C.gray400}}>
                <Shield size={11}/> Opens a print-ready document — choose "Save as PDF" in the print dialog
              </div>
            </div>
          </div>

          {/* Order Summary & CTA */}
          {pkg&&(
            <div style={{background:C.navy,borderRadius:16,padding:"18px 20px",marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:800,color:C.gold,letterSpacing:"1px",marginBottom:13}}>ORDER SUMMARY</div>
              {[{label:basePkg?.name,amt:basePkg?.price},{label:"$99 Analysis Credit",amt:-99},...ADDONS.filter(ao=>addons.has(ao.id)).map(ao=>({label:ao.name,amt:499}))].map((line,i)=>(
                <div key={i} style={{display:"flex",justifyContent:"space-between",marginBottom:7,fontSize:13,color:line.amt<0?"#4ADE80":C.white}}>
                  <span style={{opacity:0.9}}>{line.label}</span>
                  <span style={{fontWeight:600}}>{line.amt<0?`-$${Math.abs(line.amt)}`:`$${line.amt?.toLocaleString()}`}</span>
                </div>
                          ))}
              <div style={{borderTop:"1px solid rgba(255,255,255,0.12)",paddingTop:12,marginTop:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontSize:15,fontWeight:800,color:C.white}}>Total Due Today</div>
                <span style={{fontSize:30,fontWeight:900,color:C.gold}}>${total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
              </div>
              <button onClick={()=>window.open("https://link.crmvo.com/payment-link/6a32b9f471a0aa761e46538c","_blank")}
                style={{width:"100%",marginTop:16,background:C.gold,color:C.navy,border:"none",borderRadius:10,padding:16,fontSize:16,fontWeight:900,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:`0 4px 20px ${C.gold}55`,transition:"all 0.2s"}}
                onMouseEnter={e=>e.currentTarget.style.transform="scale(1.02)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
                Get Started Today — ${total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})} <ArrowRight size={17}/>
              </button>
              <div style={{marginTop:10,fontSize:11,color:"#64748B",textAlign:"center"}}>Payment options: One-Time Payment • Klarna • AfterPay • 50% + 3 Monthly Installments</div>
            </div>
          )}

          {/* Footer */}
          <div style={{textAlign:"center",padding:"8px 0 24px"}}>
            <div style={{display:"flex",justifyContent:"center",marginBottom:7}}><Logo/></div>
            <div style={{fontSize:11,color:C.gray400}}>© {new Date().getFullYear()} Get House Ready | Credit Solutions | All rights reserved</div>
            <div style={{fontSize:10,color:C.gray400,marginTop:3}}>This report is for informational purposes. Results are not guaranteed without compliance with all recommended steps.</div>
          </div>
        </div>

        {/* ── DOWNLOAD TOAST ── */}
        {downloadToast && (
          <div style={{
            position:"fixed", bottom:24, left:"50%", transform:"translateX(-50%)",
            background:C.navy, borderRadius:14, padding:"16px 20px",
            boxShadow:"0 8px 32px rgba(0,0,0,0.4)", zIndex:9999,
            border:`2px solid ${C.gold}`, maxWidth:440, width:"calc(100% - 40px)",
            display:"flex", alignItems:"flex-start", gap:12,
          }}>
            <div style={{background:C.gold,borderRadius:"50%",width:34,height:34,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              <Download size={16} color={C.navy}/>
            </div>
            <div style={{flex:1}}>
              <div style={{fontWeight:900,fontSize:14,color:C.gold,marginBottom:5}}>Report Downloaded!</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,0.88)",lineHeight:1.65}}>
                Open the downloaded <strong style={{color:C.white}}>.html file</strong> in Chrome, Safari, or Edge, then press{" "}
                <strong style={{color:C.gold}}>Ctrl+P</strong> (Windows) /{" "}
                <strong style={{color:C.gold}}>⌘+P</strong> (Mac) and choose{" "}
                <strong style={{color:C.white}}>&quot;Save as PDF&quot;</strong> from the print dialog.
              </div>
            </div>
            <button
              onClick={()=>setDownloadToast(false)}
              style={{background:"transparent",border:"none",color:"#94A3B8",cursor:"pointer",fontSize:18,lineHeight:1,padding:0,flexShrink:0}}
            >✕</button>
          </div>
        )}
      </div>
    );
  }


  // ─────────────────────────────────────────────────────────────────────────────
  //  UPLOAD SCREEN
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,display:"flex",alignItems:"center",justifyContent:"center",padding:"24px 20px"}}>
      <div style={{width:"100%",maxWidth:520}}>

        <div style={{textAlign:"center",marginBottom:22,padding:"0 8px"}}>
          <div style={{display:"flex",justifyContent:"center",marginBottom:18}}><Logo light/></div>
          <div style={{fontSize:26,fontWeight:900,color:C.white,lineHeight:1.2,marginBottom:10}}>
            Ready to Buy a Home But<br/><span style={{color:C.gold}}>Worried About Your Credit?</span>
          </div>
          <div style={{fontSize:14,color:"#CBD5E1",lineHeight:1.75,marginBottom:20,maxWidth:460,margin:"0 auto 20px"}}>
            This is exactly where your journey to homeownership begins. The <strong style={{color:C.white}}>Credit Action Plan Analysis</strong> is our first step together — a deep, three-bureau review that gives you a clear 90-day roadmap to reach your target score.
          </div>
          <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:0,marginBottom:20,flexWrap:"wrap"}}>
            {[{icon:"📋",label:"Upload Report"},{arrow:true},{icon:"🤖",label:"AI Analyzes"},{arrow:true},{icon:"🔐",label:"Create Account"},{arrow:true},{icon:"🏠",label:"View Your Plan"}].map((step,i)=>
              step.arrow?<div key={i} style={{color:C.gold,fontSize:14,fontWeight:700,padding:"0 5px"}}>→</div>:
              <div key={i} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"7px 10px",background:"rgba(255,255,255,0.07)",borderRadius:9,border:"1px solid rgba(255,255,255,0.1)"}}>
                <span style={{fontSize:16}}>{step.icon}</span>
                <span style={{fontSize:9,fontWeight:700,color:"#94A3B8",whiteSpace:"nowrap"}}>{step.label}</span>
              </div>
            )}
          </div>
          <a href={CREDIT_REPORT_URL} target="_blank" rel="noopener noreferrer"
            style={{display:"inline-flex",alignItems:"center",gap:8,background:"rgba(200,146,30,0.15)",border:`1px solid ${C.gold}55`,borderRadius:10,padding:"11px 18px",color:C.gold,fontSize:13,fontWeight:700,textDecoration:"none",marginBottom:4}}>
            <ExternalLink size={14}/> Don't have a credit report? Get all 3 for just $1 →
          </a>
          <div style={{fontSize:10,color:"#64748B",marginTop:5}}>IdentityIQ — Equifax, TransUnion &amp; Experian in one place</div>
        </div>

        {/* Upload card */}
        <div style={{background:C.white,borderRadius:20,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.35)"}}>
          <div style={{background:C.navy,padding:"18px 24px",textAlign:"center",borderBottom:`3px solid ${C.gold}`}}>
            <div style={{color:C.white,fontSize:18,fontWeight:800,marginBottom:4}}>Credit Action Plan Analysis</div>
            <div style={{display:"inline-block",background:C.gold,color:C.navy,fontWeight:800,fontSize:13,padding:"3px 16px",borderRadius:20,marginBottom:6}}>$99 Analysis · Results in Minutes</div>
            <div style={{color:"#94A3B8",fontSize:12}}>AI-powered • All 3 bureaus • Free account included</div>
          </div>
          <div style={{padding:"22px 24px"}}>
            <div onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)}
              onDrop={e=>{e.preventDefault();setDragging(false);const f=e.dataTransfer.files[0];if(f)handleFile(f)}}
              onClick={()=>document.getElementById("ghr-upload").click()}
              style={{border:`2px dashed ${dragging?C.gold:C.gray200}`,borderRadius:14,padding:"28px 20px",textAlign:"center",background:dragging?C.goldLight:C.bg,cursor:"pointer",transition:"all 0.2s"}}>
              <Upload size={36} color={dragging?C.gold:C.gray400} style={{margin:"0 auto 10px"}}/>
              <div style={{fontSize:16,fontWeight:700,color:C.gray800,marginBottom:4}}>Upload Your Credit Report</div>
              <div style={{fontSize:13,color:C.gray400,marginBottom:8}}>Drag & drop or click to browse</div>
              <div style={{fontSize:11,color:C.gray400,marginBottom:8}}>PDF, JPG, PNG, or text files accepted</div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,flexWrap:"wrap"}}>
                {["Xactus","MyScoreIQ","Cisco","Tri-Merge"].map((src,i)=>(
                  <span key={i} style={{fontSize:10,fontWeight:700,color:C.navyLight,background:"#EEF2FF",padding:"2px 8px",borderRadius:20}}>✓ {src}</span>
                ))}
              </div>
            </div>
            <input id="ghr-upload" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" style={{display:"none"}} onChange={e=>{if(e.target.files[0])handleFile(e.target.files[0])}}/>
            {error&&<div style={{marginTop:10,background:C.redLight,border:`1px solid ${C.red}30`,borderRadius:8,padding:"9px 12px",fontSize:13,color:C.red,display:"flex",alignItems:"center",gap:7}}><AlertTriangle size={13}/> {error}</div>}

            <div style={{marginTop:16,background:C.goldLight,border:`1px solid ${C.goldBorder}`,borderRadius:12,padding:16}}>
              <div style={{fontSize:11,fontWeight:800,color:C.amber,marginBottom:9}}>WHAT'S INCLUDED IN YOUR $99 ANALYSIS</div>
              {["Personalized 4-Step Credit Acceleration Plan","All 3-bureau score analysis & target score","Credit card paydown strategy","Negative item dispute roadmap","Student loan IDR opportunities","Score improvement guarantee","Downloadable PDF report","Free account — access your plan anytime"].map((item,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",gap:7,marginBottom:6}}>
                  <CheckCircle size={12} color={C.green}/>
                  <span style={{fontSize:12,color:C.gray700}}>{item}</span>
                </div>
              ))}
            </div>

            <div style={{marginTop:14,display:"flex",gap:8,flexWrap:"wrap"}}>
              <a href={CHECKOUT_VIDEO_URL} target="_blank" rel="noopener noreferrer"
                style={{flex:"1 1 180px",display:"flex",alignItems:"center",gap:9,background:C.navy,borderRadius:10,padding:"11px 14px",textDecoration:"none",border:`1px solid ${C.navyMid}`}}>
                <div style={{width:32,height:32,borderRadius:"50%",background:C.gold,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Play size={14} color={C.navy} fill={C.navy}/></div>
                <div><div style={{fontSize:11,fontWeight:800,color:C.gold}}>How It Works</div><div style={{fontSize:10,color:"#94A3B8",marginTop:1}}>Credit Analysis Explainer</div></div>
              </a>
              <a href={FORECLOSURE_VIDEO_URL} target="_blank" rel="noopener noreferrer"
                style={{flex:"1 1 180px",display:"flex",alignItems:"center",gap:9,background:"#7F1D1D",borderRadius:10,padding:"11px 14px",textDecoration:"none",border:"1px solid #991B1B"}}>
                <div style={{width:32,height:32,borderRadius:"50%",background:C.red,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><Play size={14} color={C.white} fill={C.white}/></div>
                <div><div style={{fontSize:11,fontWeight:800,color:"#FCA5A5"}}>Facing Foreclosure?</div><div style={{fontSize:10,color:"#FCA5A580",marginTop:1}}>Foreclosure Bailout Plan</div></div>
              </a>
            </div>

            {/* ── RETURNING CLIENT LOGIN ── */}
            <div style={{marginTop:16,borderTop:`1px solid ${C.gray200}`,paddingTop:14}}>
              <button onClick={()=>{setShowLogin(!showLogin);setLoginError("");setShowForgot(false);}}
                style={{width:"100%",background:showLogin?C.navy:"transparent",border:`1px solid ${showLogin?C.navy:C.gray200}`,borderRadius:10,padding:"11px 16px",color:showLogin?C.gold:C.gray600,fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,transition:"all 0.2s"}}>
                <Lock size={13}/> {showLogin?"▲ Close":"Returning client? Login to access your saved analysis →"}
              </button>

              {showLogin && !showForgot && (
                <div style={{marginTop:10,background:C.bg,border:`1px solid ${C.gray200}`,borderRadius:12,padding:"16px 18px"}}>
                  <div style={{fontSize:12,fontWeight:800,color:C.navy,marginBottom:12}}>🔐 RETURNING CLIENT LOGIN</div>
                  <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:10}}>
                    <input type="email" placeholder="Email address"
                      value={loginEmail} onChange={e=>setLoginEmail(e.target.value)}
                      style={{border:`1px solid ${C.gray200}`,borderRadius:8,padding:"10px 12px",fontSize:13,outline:"none",color:C.gray800,fontFamily:"system-ui",boxSizing:"border-box"}}/>
                    <input type="number" placeholder="Your PIN"
                      value={loginPin} onChange={e=>setLoginPin(e.target.value.replace(/\D/g,"").slice(0,6))}
                      style={{border:`1px solid ${C.gray200}`,borderRadius:8,padding:"10px 12px",fontSize:13,outline:"none",color:C.gray800,fontFamily:"system-ui",boxSizing:"border-box"}}/>
                  </div>
                  {loginError&&<div style={{fontSize:12,color:C.red,marginBottom:10,display:"flex",alignItems:"flex-start",gap:6,lineHeight:1.5}}><AlertTriangle size={12} style={{flexShrink:0,marginTop:2}}/>{loginError}</div>}
                  <button onClick={handleLogin} disabled={!loginEmail||loginPin.length<4||loginLoading}
                    style={{width:"100%",background:(!loginEmail||loginPin.length<4)?C.gray100:C.navy,color:(!loginEmail||loginPin.length<4)?C.gray400:C.gold,border:"none",borderRadius:9,padding:"12px 0",fontSize:13,fontWeight:800,cursor:(!loginEmail||loginPin.length<4)?"not-allowed":"pointer",marginBottom:10,transition:"all 0.2s"}}>
                    {loginLoading?"Loading your analysis…":"Access My Saved Analysis →"}
                  </button>
                  <div style={{textAlign:"center"}}>
                    <span onClick={()=>{setShowForgot(true);setForgotEmail(loginEmail);setForgotStep("email");setForgotError("");setForgotFallback("");}}
                      style={{fontSize:12,color:C.navyLight,cursor:"pointer",textDecoration:"underline",fontWeight:600}}>
                      Forgot your PIN?
                    </span>
                  </div>
                </div>
              )}

              {/* ── FORGOT PIN FLOW ── */}
              {showLogin && showForgot && (
                <div style={{marginTop:10,background:C.bg,border:`1px solid ${C.gray200}`,borderRadius:12,padding:"16px 18px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                    <div style={{fontSize:12,fontWeight:800,color:C.navy}}>🔑 RESET YOUR PIN</div>
                    <span onClick={()=>{setShowForgot(false);setForgotStep("email");setForgotFallback("");}} style={{fontSize:12,color:C.gray500,cursor:"pointer",textDecoration:"underline"}}>← Back to login</span>
                  </div>

                  {forgotStep==="email"&&(
                    <>
                      <div style={{fontSize:12,color:C.gray600,marginBottom:10,lineHeight:1.5}}>Enter the email address on your account and we'll send you a reset code.</div>
                      <input type="email" placeholder="Your account email"
                        value={forgotEmail} onChange={e=>setForgotEmail(e.target.value)}
                        style={{width:"100%",border:`1px solid ${C.gray200}`,borderRadius:8,padding:"10px 12px",fontSize:13,outline:"none",color:C.gray800,fontFamily:"system-ui",marginBottom:8,boxSizing:"border-box"}}/>
                      {forgotError&&<div style={{fontSize:12,color:C.red,marginBottom:8,display:"flex",gap:6,alignItems:"flex-start"}}><AlertTriangle size={12} style={{flexShrink:0,marginTop:2}}/>{forgotError}</div>}
                      <button onClick={handleForgotSend} disabled={!forgotEmail||forgotLoading}
                        style={{width:"100%",background:forgotEmail?C.navy:C.gray100,color:forgotEmail?C.gold:C.gray400,border:"none",borderRadius:9,padding:"12px 0",fontSize:13,fontWeight:800,cursor:forgotEmail?"pointer":"not-allowed",transition:"all 0.2s"}}>
                        {forgotLoading?"Sending…":"Send Reset Code"}
                      </button>
                    </>
                  )}

                  {forgotStep==="code"&&(
                    <>
                      <div style={{fontSize:12,color:C.gray600,marginBottom:10,lineHeight:1.5}}>Enter the 6-digit code sent to <strong>{forgotEmail}</strong>, then set your new PIN.</div>
                      {forgotFallback&&(
                        <div style={{background:"#FFF3CD",border:"1px solid #FFC107",borderRadius:8,padding:"10px 14px",marginBottom:10,textAlign:"center"}}>
                          <div style={{fontSize:10,fontWeight:700,color:"#856404",marginBottom:3}}>⚠ EmailJS not configured — reset code:</div>
                          <div style={{fontSize:26,fontWeight:900,color:"#856404",letterSpacing:"5px"}}>{forgotFallback}</div>
                        </div>
                      )}
                      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:8}}>
                        <input type="number" placeholder="6-digit reset code"
                          value={forgotCode} onChange={e=>setForgotCode(e.target.value.replace(/\D/g,"").slice(0,6))}
                          style={{border:`1px solid ${C.gray200}`,borderRadius:8,padding:"10px 12px",fontSize:16,textAlign:"center",letterSpacing:"4px",outline:"none",fontFamily:"monospace",boxSizing:"border-box"}}/>
                        <input type="number" placeholder="New PIN (4–6 digits)"
                          value={forgotNewPin} onChange={e=>setForgotNewPin(e.target.value.replace(/\D/g,"").slice(0,6))}
                          style={{border:`1px solid ${C.gray200}`,borderRadius:8,padding:"10px 12px",fontSize:13,outline:"none",fontFamily:"system-ui",boxSizing:"border-box"}}/>
                      </div>
                      {forgotError&&<div style={{fontSize:12,color:C.red,marginBottom:8,display:"flex",gap:6,alignItems:"flex-start"}}><AlertTriangle size={12} style={{flexShrink:0,marginTop:2}}/>{forgotError}</div>}
                      <button onClick={handleForgotReset} disabled={forgotCode.length!==6||forgotNewPin.length<4||forgotLoading}
                        style={{width:"100%",background:(forgotCode.length===6&&forgotNewPin.length>=4)?C.navy:C.gray100,color:(forgotCode.length===6&&forgotNewPin.length>=4)?C.gold:C.gray400,border:"none",borderRadius:9,padding:"12px 0",fontSize:13,fontWeight:800,cursor:(forgotCode.length===6&&forgotNewPin.length>=4)?"pointer":"not-allowed",transition:"all 0.2s"}}>
                        {forgotLoading?"Updating…":"Reset PIN & Login →"}
                      </button>
                    </>
                  )}

                  {forgotStep==="done"&&(
                    <div style={{textAlign:"center",padding:"10px 0"}}>
                      <CheckCircle size={32} color={C.green} style={{margin:"0 auto 8px"}}/>
                      <div style={{fontSize:14,fontWeight:800,color:C.green,marginBottom:6}}>PIN Reset Successfully!</div>
                      <div style={{fontSize:12,color:C.gray600,marginBottom:12}}>Your new PIN is saved. Login with your email and new PIN.</div>
                      <button onClick={()=>{setShowForgot(false);setForgotStep("email");setLoginPin(forgotNewPin);setLoginEmail(forgotEmail);}}
                        style={{background:C.navy,color:C.gold,border:"none",borderRadius:9,padding:"10px 20px",fontSize:13,fontWeight:800,cursor:"pointer"}}>
                        Go to Login →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{marginTop:12,textAlign:"center",fontSize:11,color:C.gray400,display:"flex",alignItems:"center",justifyContent:"center",gap:4}}>
              <Shield size={10}/> Your data is encrypted and stored securely
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
