import test from "node:test";import assert from "node:assert/strict";
import {createDraftMemoPdf} from "../src/lib/draft-memo-pdf.mjs";import {canSharePdfFile,sharePdfFile} from "../src/lib/pdf-sharing.mjs";
import { NonEnglishInvoiceTextError } from "../src/lib/invoice-english-text.mjs";
import { createDraftMemoPdf as createLegacyDraftMemoPdf } from "../src/lib/legacy-draft-memo-pdf.mjs";
import { createInvoicePdf } from "../src/lib/invoice-slip-pdf.mjs";
const sample={shop:{name:"QA Shop",owner:"QA Owner",address:"Dhaka",phone:"0100",mapUrl:"https://maps.google.com/?q=Dhaka"},lines:[{name:"Product A",quantity:"2",unit:"pcs",unitPrice:"10.00",lineTotal:"20.00"}],totals:{subtotal:"20.00",discount:null,tax:null,taxLabel:null,grandTotal:"20.00",paid:null,due:null},qrDataUrl:""};
test("PDF is one A6 portrait page with a draft marker and 105x148 mm geometry",()=>{const p=createDraftMemoPdf(sample),s=p.internal.pageSize;assert.ok(Math.abs(s.getWidth()-105)<.02);assert.ok(Math.abs(s.getHeight()-148)<.02);assert.equal(p.getNumberOfPages(),1);assert.ok(p.internal.pages.flat().join(" ").includes("DRAFT ONLY - NOT AN ISSUED INVOICE"));const b=p.output("arraybuffer");assert.equal(new TextDecoder().decode(b.slice(0,5)),"%PDF-");});
test("long descriptions and multiple items continue on numbered A6 pages",()=>{const many={...sample,lines:Array.from({length:20},(_,i)=>({name:`Long product ${i} description with handling, source, package and storage details. `.repeat(3),quantity:"1",unit:"pcs",unitPrice:"1.00",lineTotal:"1.00"}))};const pdf=createDraftMemoPdf(many);const count=pdf.getNumberOfPages();assert.ok(count>1);for(let i=1;i<=count;i++)assert.ok(pdf.internal.pages[i].join(" ").includes(`Page ${i} of ${count}`));const text=pdf.internal.pages.flat().join(" ");for(let i=0;i<20;i++)assert.ok(text.includes(`Long product ${i}`));});
test("A6 draft PDF uses currency codes and currency-specific precision",()=>{for(const [currency,amount,expected] of [["BDT","12.3","BDT 12.30"],["INR","12.3","INR 12.30"],["USD","12.3","USD 12.30"],["EUR","12.3","EUR 12.30"],["KWD","1.234","KWD 1.234"],["JPY","123","JPY 123"]]){const pdf=createDraftMemoPdf({...sample,currency,lines:[{name:"Synthetic item",quantity:"1",unit:"pc",unitPrice:amount,lineTotal:amount}],totals:{subtotal:amount,grandTotal:amount}});const content=pdf.internal.pages.flat().join(" ");assert.ok(content.includes(expected),`${currency} must format as ${expected}`);assert.equal(pdf.getNumberOfPages(),1);}});
test("A6 draft PDF rejects values tagged with a different currency",()=>{assert.throws(()=>createDraftMemoPdf({...sample,currency:"USD",lines:[{...sample.lines[0],unitPrice:"EUR 10.00"}]}),/PDF_CURRENCY_MISMATCH/);});
test("A6 generator rejects Bengali in legacy shop, customer, item, unit, and optional text without mutating the draft",()=>{
  const cases=[
    d=>{d.shop.name="দোকান";},
    d=>{d.shop.address="ঢাকা";},
    d=>{d.customer={name:"গ্রাহক"};},
    d=>{d.lines[0].name="মাছ";},
    d=>{d.lines[0].unit="পিস";},
    d=>{d.optional={orderType:"খাবার"};},
    d=>{d.optional={counterReference:"কাউন্টার"};},
    d=>{d.optional={paymentMethod:"নগদ"};},
  ];
  for(const mutate of cases){const legacy=structuredClone(sample);mutate(legacy);const before=JSON.stringify(legacy);assert.throws(()=>createDraftMemoPdf(legacy),error=>error instanceof NonEnglishInvoiceTextError&&error.code==="ENGLISH_TEXT_REQUIRED"&&/Enter an English version/.test(error.message));assert.equal(JSON.stringify(legacy),before);}
});
test("legacy drafts and restored backup payloads remain intact when English-only PDF generation is blocked",()=>{
  const backup={schemaVersion:1,drafts:[{...structuredClone(sample),id:"legacy-1",lines:[{...sample.lines[0],name:"মাছ"}]}]};
  const before=JSON.stringify(backup);
  assert.throws(()=>createDraftMemoPdf(backup.drafts[0]),/ENGLISH_TEXT_REQUIRED/);
  const restored=JSON.parse(JSON.stringify(backup));
  assert.equal(restored.drafts[0].lines[0].name,"মাছ");
  assert.equal(JSON.stringify(backup),before);
});
test("every invoice PDF generator refuses Bengali user data before drawing",()=>{
  const legacy={shop:{name:"দোকান",address:"Dhaka",phone:"555-0100"},lines:[{name:"Product",quantity:"1",unit:"pc",unitPrice:"BDT 1.00",lineTotal:"BDT 1.00"}],totals:{grandTotal:"1.00"}};
  assert.throws(()=>createLegacyDraftMemoPdf(legacy),error=>error instanceof NonEnglishInvoiceTextError&&error.field==="shop name");
  assert.throws(()=>createInvoicePdf(legacy),error=>error instanceof NonEnglishInvoiceTextError&&error.field==="shop name");
});
test("share capability requires PDF File and Web Share file support",()=>{const f=new File(["%PDF-"],"bill.pdf",{type:"application/pdf"});assert.equal(canSharePdfFile(f,{canShare:()=>true,share:()=>Promise.resolve()}),true);assert.equal(canSharePdfFile(f,{canShare:()=>false,share:()=>Promise.resolve()}),false);assert.equal(canSharePdfFile(f,{share:()=>Promise.resolve()}),false);assert.equal(canSharePdfFile(new File(["x"],"x.txt",{type:"text/plain"}),{canShare:()=>true,share:()=>Promise.resolve()}),false);});
test("navigator.share receives the actual PDF File",async()=>{const f=new File(["%PDF-"],"bill.pdf",{type:"application/pdf"});let arg;assert.deepEqual(await sharePdfFile(f,{canShare:()=>true,share:async x=>{arg=x;}}),{shared:true});assert.deepEqual(arg.files,[f]);assert.equal(arg.files[0].type,"application/pdf");});
test("unsupported and user-cancelled sharing return fallback states",async()=>{const f=new File(["%PDF-"],"bill.pdf",{type:"application/pdf"});assert.deepEqual(await sharePdfFile(f,{canShare:()=>false,share:()=>{}}),{shared:false,reason:"unsupported"});const e=new Error("cancel");e.name="AbortError";assert.deepEqual(await sharePdfFile(f,{canShare:()=>true,share:()=>Promise.reject(e)}),{shared:false,reason:"cancelled"});});
test("share rejection returns failure rather than claiming delivery",async()=>{const f=new File(["%PDF-"],"bill.pdf",{type:"application/pdf"});assert.deepEqual(await sharePdfFile(f,{canShare:()=>true,share:()=>Promise.reject(new Error("share failed"))}),{shared:false,reason:"failed"});});
