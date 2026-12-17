"""Create deterministic PNG/SVG screen concepts for the offline DokanTools design package."""
from pathlib import Path
from html import escape
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1440, 960

def txt(x, y, value, size=14, color="#17231f", weight=400):
    return f'<text x="{x}" y="{y}" fill="{color}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="{size}" font-weight="{weight}">{escape(str(value))}</text>'

def rect(x, y, w, h, fill="#ffffff", rx=14, stroke="#e2e8e3"):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}"/>'

def line(x1, y1, x2, y2, color="#e8ede8", width=1):
    return f'<path d="M{x1} {y1}H{x2}" stroke="{color}" stroke-width="{width}"/>'

def button(x, y, label, primary=False, width=None):
    width = width or max(84, len(label) * 7 + 26)
    fill = "#087f5b" if primary else "#ffffff"
    color = "#ffffff" if primary else "#244138"
    stroke = "#087f5b" if primary else "#dce5dd"
    return rect(x, y, width, 36, fill, 10, stroke) + txt(x + 13, y + 23, label, 12, color, 700)

def pill(x, y, label, tone="green"):
    bg, fg = {"green": ("#e7f4ed", "#17764f"), "amber": ("#fff1d7", "#8a5a00"), "gray": ("#eff2ef", "#68756e"), "red": ("#fcebea", "#a53632")}[tone]
    width = len(label) * 6.5 + 22
    return rect(x, y, width, 25, bg, 12, bg) + txt(x + 11, y + 17, label, 10, fg, 750)

def card_title(x, y, title, sub=None):
    out = txt(x, y, title, 16, "#17231f", 750)
    if sub:
        out += txt(x, y + 21, sub, 11, "#7a8880", 400)
    return out

def kpi(x, y, label, value, note, icon, tone="green"):
    color = "#087f5b" if tone == "green" else "#d98a16"
    return (rect(x, y, 263, 125) + txt(x + 17, y + 26, label, 11, "#66756f", 600)
            + rect(x + 218, y + 15, 31, 31, "#e7f4ed" if tone == "green" else "#fff1d7", 10, "none")
            + txt(x + 228, y + 36, icon, 14, color, 800) + txt(x + 17, y + 71, value, 25, "#17231f", 780)
            + txt(x + 17, y + 101, note, 10, "#7a8880", 400))

NAV = ["Overview", "Inventory", "Products", "Purchases", "Sales & Profit", "Expenses", "Invoice Draft", "Shop Profile"]
ICONS = ["▦", "▤", "◇", "↙", "↗", "−", "▧", "⌂"]
SCREENS = [
    ("01-overview", "Overview", "Your shop at a glance", "Sales, stock, and recent activity in one calm workspace."),
    ("02-inventory", "Inventory", "Inventory", "Know what is on hand and what it is worth."),
    ("03-products", "Products", "Products", "Choose and manage your product prices."),
    ("04-purchases", "Purchases", "Purchases", "Record stock received and allocate direct inbound costs."),
    ("05-sales-profit", "Sales & Profit", "Sales & profit", "Review completed-sale results for the selected period."),
    ("06-expenses", "Expenses", "Expenses", "Keep operating overhead separate from product costs."),
    ("07-invoice-draft", "Invoice Draft", "Invoice draft", "Prepare a customer draft without changing stock."),
    ("08-shop-profile", "Shop Profile", "Shop profile", "Manage shop identity and owner-controlled public details."),
]

def shell(active, title, subtitle):
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
             '<rect width="1440" height="960" fill="#f5f6f1"/>',
             rect(0, 0, W, 32, "#fff4d6", 0, "#f0dfb2"),
             txt(470, 21, "DESIGN PREVIEW  ·  SYNTHETIC SAMPLE DATA  ·  NOT CONNECTED TO YOUR SHOP", 10, "#74500a", 700),
             '<rect x="0" y="32" width="238" height="928" fill="#073b32"/>',
             rect(21, 53, 40, 40, "#eafff3", 12, "#eafff3"), txt(35, 80, "D", 21, "#073b32", 850),
             txt(73, 72, "DokanTools", 19, "#f3fff6", 780), txt(73, 88, "RETAIL WORKSPACE", 8, "#a7c3b4", 650),
             rect(17, 111, 204, 59, "#154b3e", 13, "#416b5d"), rect(28, 123, 34, 34, "#b9e8cc", 11, "#b9e8cc"),
             txt(39, 145, "N", 14, "#144d38", 800), txt(72, 136, "Northstar Market", 12, "#ffffff", 700),
             txt(72, 153, "Sample workspace · Owner", 9, "#b5cfc0", 400), txt(24, 198, "WORKSPACE", 9, "#8eb3a0", 750)]
    y = 230
    for nav, icon in zip(NAV, ICONS):
        if nav == active:
            parts.append(rect(13, y - 17, 211, 42, "#f5fff8", 11, "#f5fff8"))
            fg, fw = "#073b32", 750
        else:
            fg, fw = "#d6e9dd", 500
        parts += [txt(29, y + 8, icon, 16, fg, 750), txt(57, y + 7, nav, 12, fg, fw)]
        y += 47
    parts += [line(23, 885, 214, 885, "#416b5d"), txt(26, 910, "●  Offline preview · Sample mode", 10, "#b5cfc0", 500),
              '<rect x="238" y="32" width="1202" height="71" fill="#ffffff" stroke="#e2e8e3"/>',
              txt(270, 73, "Workspace   ›", 12, "#66756f", 450), txt(358, 73, active, 12, "#17231f", 700),
              txt(1120, 73, "Preview currency", 10, "#66756f", 500), rect(1225, 49, 72, 34, "#ffffff", 9, "#dce5dd"),
              txt(1240, 71, "USD  ⌄", 11, "#17231f", 700), rect(1310, 51, 32, 32, "#dff1e6", 16, "#dff1e6"), txt(1321, 72, "N", 12, "#073b32", 800),
              txt(270, 153, title, 29, "#17231f", 780), txt(270, 180, subtitle, 12, "#66756f", 400)]
    return parts

def table(x, y, widths, headers, rows, row_h=49):
    total=sum(widths)
    out=[rect(x,y,total,40,"#fafbf9",10,"#e2e8e3")]
    cx=x+14
    for h,w in zip(headers,widths):
        out.append(txt(cx,y+25,h.upper(),9,"#8b9690",750)); cx+=w
    for ri,row in enumerate(rows):
        yy=y+40+ri*row_h
        out.extend([line(x,yy+row_h,total+x,yy+row_h,"#edf0ed")])
        cx=x+14
        for ci,(cell,w) in enumerate(zip(row,widths)):
            color="#17231f"; weight=500; val=cell
            if isinstance(cell,tuple): val,color,weight=cell
            out.append(txt(cx,yy+29,val,11,color,weight)); cx+=w
    return "".join(out)

def overview():
    p=shell("Overview","Good morning, Northstar","A clear view of your shop today.")
    p += [button(1080,126,"New draft"), button(1192,126,"＋ Record purchase",True,156)]
    vals=[("Sales today","$428.75","↑ 8.2% vs previous day","↗"),("Gross profit","$146.40","From completed sales","◒"),("Inventory value","$682.19","At average landed cost","▤"),("Low-stock items","2","Review reorder list","!")]
    for i,v in enumerate(vals): p.append(kpi(270+i*279,211,*v,tone="amber" if i==3 else "green"))
    p += [rect(270,354,697,330), card_title(292,385,"Sales and gross profit"),
          '<path d="M300 600 C380 565 410 530 470 552 S560 480 625 505 S700 445 770 475 S865 418 942 440" fill="none" stroke="#0d9562" stroke-width="4" stroke-linecap="round"/>',
          '<path d="M300 625 C380 608 410 585 470 598 S560 554 625 566 S700 526 770 548 S865 505 942 520" fill="none" stroke="#b8d9c5" stroke-width="3" stroke-linecap="round"/>',
          txt(300,656,"MON          TUE          WED          THU          FRI          SAT          SUN",9,"#83928a",500),
          rect(984,354,426,330),card_title(1007,385,"Recent activity"),
          txt(1008,432,"↗   Sale recorded · 2 products",11,"#17231f",650),txt(1027,451,"Today, 10:42 AM",9,"#7a8880",400),txt(1340,440,"$22.15",11,"#17231f",700),
          line(1007,466,1388,466),txt(1008,495,"↙   Purchase received · 4 products",11,"#17231f",650),txt(1027,514,"Yesterday",9,"#7a8880",400),txt(1340,503,"$186.40",11,"#17231f",700),
          line(1007,530,1388,530),txt(1008,559,"−   Expense · Utilities",11,"#17231f",650),txt(1027,578,"Dec 16",9,"#7a8880",400),txt(1340,567,"$86.50",11,"#17231f",700),
          rect(270,705,697,215),card_title(292,737,"Low-stock watch"),
          txt(295,786,"Cotton Tote Bag",11,"#17231f",700),txt(295,808,"7 pieces remaining · reorder at 8",9,"#7a8880",400),pill(840,775,"LOW STOCK","amber"),
          line(292,828,944,828),txt(295,860,"Ceramic Mug",11,"#17231f",700),txt(295,881,"0 pieces remaining · reorder at 6",9,"#7a8880",400),pill(840,849,"OUT OF STOCK","red"),
          rect(984,705,426,215),card_title(1007,737,"Quick actions"),button(1007,766,"＋ Add product",False,175),button(1192,766,"＋ Add expense",False,180),button(1007,815,"Create invoice draft",True,365),
          txt(1008,882,"Drafts never decrease stock. Completed sales are separate.",9,"#66756f",450),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def inventory():
    p=shell("Inventory","Inventory","See on-hand quantity, landed cost, and stock value.")
    p += [button(1204,126,"＋ Receive stock",True,168)]
    for i,v in enumerate([("Tracked products","5","Across sample catalogue","▤"),("Units on hand","130","Across all units","▦"),("Stock value","$682.19","Weighted-average landed cost","◈"),("Needs attention","2","Low or out of stock","!" )]): p.append(kpi(270+i*279,211,*v,tone="amber" if i==3 else "green"))
    p += [rect(270,354,1140,566),card_title(292,385,"On-hand inventory"),txt(292,409,"Stock history is auditable; new quantities come from receipts and completed sales.",10,"#7a8880",400),
          table(292,433,[335,100,125,150,165,150],["Product","Unit","On hand","Latest purchase","Avg. landed cost","Stock value"],[
            ["Roast Coffee 250g","bag","42","$4.15","$4.42","$185.64"],["Olive Oil 500ml","bottle","18","$7.60","$8.05","$144.90"],[("Cotton Tote Bag","#8a5a00",700),"piece",("7 · Low","#8a5a00",700),"$2.10","$2.42","$16.94"],["Notebook A5","piece","63","$1.20","$1.34","$84.42"],[("Ceramic Mug","#a53632",700),"piece",("0 · Out","#a53632",700),"$3.80","$4.10","$0.00"]],row_h=72),
          txt(292,884,"Stock value = on-hand quantity × moving weighted-average landed cost.",10,"#66756f",500),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def products():
    p=shell("Products","Product catalogue","Set the price your shop chooses; suggestions never overwrite it automatically.")
    p += [button(1208,126,"＋ Add product",True,164),rect(270,211,1140,109,"#f3faf5",15,"#e2f0e6"),txt(294,246,"PRICE SUGGESTIONS ARE OPTIONAL",10,"#17764f",800),txt(294,271,"Review landed cost, choose a markup, and explicitly save the final selling price.",11,"#365e48",450),button(1197,239,"Price settings",False,184),
          rect(270,340,1140,580),card_title(292,372,"Products and pricing"),table(292,394,[268,76,88,134,140,127,88,104],["Product","Unit","On hand","Latest cost","Avg. landed","Sale price","Markup","Action"],[
            ["Roast Coffee 250g","bag","42","$4.15","$4.42","$6.90","56%","Edit"],["Olive Oil 500ml","bottle","18","$7.60","$8.05","$12.50","55%","Edit"],["Cotton Tote Bag","piece","7","$2.10","$2.42","$5.00","107%","Edit"],["Notebook A5","piece","63","$1.20","$1.34","$3.25","142%","Edit"],["Ceramic Mug","piece","0","$3.80","$4.10","$8.00","95%","Edit"]],row_h=76),txt(292,879,"Purchase cost, landed cost, suggested price, and saved shop price remain separate values.",10,"#66756f",450),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def purchases():
    p=shell("Purchases","Purchase receipt","Record received stock and allocate costs that bring it into saleable condition.")
    p += [rect(270,211,700,710),card_title(294,244,"New purchase receipt","Supplier, receipt date, quantities, and direct inbound costs."),pill(839,225,"SAMPLE DRAFT","gray"),
          txt(294,302,"SUPPLIER",9,"#66756f",700),rect(294,316,306,42),txt(309,342,"Greenway Wholesale",11,"#17231f",500),txt(619,302,"RECEIPT DATE",9,"#66756f",700),rect(619,316,327,42),txt(635,342,"18 Dec 2026",11,"#17231f",500),
          txt(294,392,"PRODUCT",9,"#66756f",700),rect(294,406,652,42),txt(309,432,"Roast Coffee 250g · bag",11,"#17231f",500),
          txt(294,483,"QUANTITY",9,"#66756f",700),rect(294,497,194,42),txt(309,523,"12",11,"#17231f",500),txt(509,483,"PURCHASE UNIT COST (USD)",9,"#66756f",700),rect(509,497,210,42),txt(524,523,"$4.10",11,"#17231f",500),txt(740,483,"REFERENCE",9,"#66756f",700),rect(740,497,206,42),txt(754,523,"PO-2048",11,"#17231f",500),
          txt(294,574,"FREIGHT / HANDLING (USD)",9,"#66756f",700),rect(294,588,306,42),txt(309,614,"$6.00",11,"#17231f",500),txt(619,574,"OTHER DIRECT COSTS (USD)",9,"#66756f",700),rect(619,588,327,42),txt(635,614,"$0.00",11,"#17231f",500),
          rect(294,658,652,1,"#e2e8e3",0,"#e2e8e3"),txt(294,690,"Line item",11,"#66756f",600),txt(704,690,"Product value",10,"#66756f",600),txt(823,690,"Allocated cost",10,"#66756f",600),txt(294,725,"12 × Roast Coffee 250g",11,"#17231f",650),txt(704,725,"$49.20",11,"#17231f",650),txt(823,725,"$6.00",11,"#17231f",650),
          rect(294,763,652,122,"#f5faf6",13,"#e1efe5"),txt(315,792,"Product value",11,"#66756f",450),txt(863,792,"$49.20",11,"#17231f",700),txt(315,822,"Direct inbound costs",11,"#66756f",450),txt(863,822,"$6.00",11,"#17231f",700),txt(315,857,"Estimated landed unit cost",12,"#17231f",750),txt(845,857,"$4.60 / bag",14,"#087f5b",800),
          rect(991,211,419,710),card_title(1015,244,"Costing guide"),txt(1015,284,"Purchase cost",11,"#17231f",700),txt(1015,304,"Supplier price for the product quantity.",10,"#66756f",450),line(1015,323,1386,323),txt(1015,354,"Direct inbound cost",11,"#17231f",700),txt(1015,374,"Freight and handling are allocated by product value.",10,"#66756f",450),line(1015,393,1386,393),txt(1015,424,"Landed cost",11,"#17231f",700),txt(1015,444,"Purchase value plus allocated direct cost.",10,"#66756f",450),
          rect(1015,487,371,116,"#fff8e9",13,"#f1e4c7"),txt(1032,517,"CHECK BEFORE RECORDING",9,"#8a5a00",800),txt(1032,542,"This receipt changes stock in the real app only",10,"#765613",450),txt(1032,562,"after you confirm and save it.",10,"#765613",450),button(1015,635,"Record sample receipt",True,371),txt(1015,692,"This prototype does not write to a database.",10,"#7a8880",450),txt(1015,712,"All amounts shown are illustrative.",10,"#7a8880",450),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def sales():
    p=shell("Sales & Profit","Sales & profit","Understand revenue, cost of goods sold, and shop overhead.")
    p += [rect(270,211,1140,78,"#073b32",16,"#073b32"),txt(294,241,"A clear view of completed sales",17,"#f1fff5",750),txt(294,264,"Draft invoices are excluded. This is a shop-management estimate, not tax accounting.",10,"#c7e4d2",450),button(1214,231,"Date range  ⌄",False,169)]
    for i,v in enumerate([("Completed-sale revenue","$428.75","Dec 1 – Dec 18","↗"),("Cost of goods sold","$282.35","Moving weighted average","▤"),("Gross profit","$146.40","Revenue − COGS","◒"),("Operating expenses","$129.25","Selected date range","−")]): p.append(kpi(270+i*279,310,*v))
    p += [rect(270,459,715,453),card_title(293,491,"Profit trend","Illustrative daily summary · sample values"),
          '<path d="M302 807 C375 787 420 720 487 741 S590 655 649 692 S754 624 809 658 S899 594 954 610" fill="none" stroke="#0d9562" stroke-width="4" stroke-linecap="round"/>',
          '<path d="M302 831 C375 819 420 783 487 797 S590 749 649 767 S754 720 809 742 S899 693 954 710" fill="none" stroke="#e4a438" stroke-width="3" stroke-linecap="round"/>',
          txt(305,865,"DEC 1                 DEC 7                 DEC 12                DEC 18",9,"#83928a",500),
          rect(1003,459,407,453),card_title(1027,491,"Net profit calculation"),txt(1027,544,"Gross profit",11,"#66756f",500),txt(1324,544,"$146.40",12,"#17231f",700),line(1027,563,1386,563),txt(1027,590,"Operating expenses",11,"#66756f",500),txt(1324,590,"− $129.25",12,"#17231f",700),line(1027,609,1386,609),txt(1027,651,"Estimated net profit",13,"#17231f",750),txt(1310,651,"$17.15",18,"#087f5b",800),rect(1027,683,359,96,"#f3faf5",13,"#e2f0e6"),txt(1044,713,"Gross profit = revenue − COGS",10,"#365e48",650),txt(1044,739,"Net profit = gross profit − expenses",10,"#365e48",650),txt(1027,819,"Completed sale snapshots are immutable.",10,"#66756f",500),txt(1027,840,"Returns/reversals are not shown in this concept.",9,"#8b9690",400),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def expenses():
    p=shell("Expenses","Operating expenses","Track recurring shop overhead separately from stock acquisition costs.")
    p += [button(1240,126,"＋ Add expense",True,142),kpi(270,211,"This month","$129.25","3 sample entries","−"),kpi(549,211,"Largest category","Utilities","$86.50 sample total","◈"),kpi(828,211,"Latest entry","Dec 16","Local delivery fuel","◷"),kpi(1107,211,"Net-profit impact","− $129.25","Deducted after gross profit","↘","amber"),
          rect(270,354,695,566),card_title(292,386,"Expense history"),table(292,409,[114,135,277,112],["Date","Category","Description","Amount"],[
              ["Dec 16","Utilities","Monthly electricity","$86.50"],["Dec 15","Transport","Local delivery fuel","$24.00"],["Dec 12","Supplies","Packing materials","$18.75"]],row_h=67),txt(292,692,"Date range: December 1 – December 18",10,"#66756f",500),
          rect(988,354,422,566),card_title(1012,386,"Add an expense","Synthetic preview form"),txt(1012,435,"DATE",9,"#66756f",700),rect(1012,449,374,41),txt(1027,475,"18 Dec 2026",11,"#17231f",500),txt(1012,520,"CATEGORY",9,"#66756f",700),rect(1012,534,374,41),txt(1027,560,"Utilities  ⌄",11,"#17231f",500),txt(1012,605,"DESCRIPTION",9,"#66756f",700),rect(1012,619,374,41),txt(1027,645,"Internet service",11,"#17231f",500),txt(1012,690,"AMOUNT (USD)",9,"#66756f",700),rect(1012,704,374,41),txt(1027,730,"$35.00",11,"#17231f",500),button(1012,768,"Add sample expense",True,374),txt(1012,830,"In the concept, this updates sample totals only.",10,"#66756f",450),txt(1012,850,"It is not connected to a shop database.",10,"#66756f",450),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def invoice():
    p=shell("Invoice Draft","Invoice draft","Prepare a customer draft. Saving it never changes stock.")
    p += [pill(1204,132,"DRAFT · NOT ISSUED","amber"),rect(270,211,695,710),card_title(293,244,"New sale draft","Product and selected price are snapshots."),
          txt(293,296,"CUSTOMER",9,"#66756f",700),rect(293,310,650,40),txt(308,336,"Walk-in customer",11,"#17231f",500),
          txt(293,379,"ADD CATALOGUE PRODUCT",9,"#66756f",700),rect(293,393,514,40),txt(308,419,"Roast Coffee 250g · $6.90",11,"#17231f",500),button(816,393,"＋ Add line",False,127),
          table(293,455,[282,86,125,117],["Item","Qty","Unit price","Line total"],[
            ["Roast Coffee 250g","2","$6.90","$13.80"],["Notebook A5","1","$3.25","$3.25"]],row_h=72),
          txt(635,644,"Draft total",12,"#66756f",600),txt(819,644,"$17.05",18,"#17231f",800),line(293,668,943,668),
          rect(293,696,650,74,"#fff8e9",13,"#f1e4c7"),txt(311,725,"INVOICE ISSUANCE OFF",10,"#8a5a00",800),txt(311,747,"This draft is not an issued invoice and does not change stock.",10,"#765613",450),button(293,796,"Save draft",False,135),button(439,796,"Record completed sale",True,205),
          rect(988,211,422,710),card_title(1012,244,"Customer preview","Synthetic sample"),rect(1012,278,374,576,"#ffffff",14,"#e2e8e3"),txt(1034,312,"NORTHSTAR MARKET",10,"#087f5b",800),txt(1034,350,"Draft memo",21,"#17231f",780),txt(1034,373,"Sample customer · Dec 18, 2026",9,"#7a8880",450),line(1034,394,1365,394),txt(1034,429,"2 × Roast Coffee 250g",10,"#17231f",500),txt(1300,429,"$13.80",10,"#17231f",700),line(1034,447,1365,447),txt(1034,481,"1 × Notebook A5",10,"#17231f",500),txt(1300,481,"$3.25",10,"#17231f",700),line(1034,499,1365,499),txt(1034,535,"Total",12,"#17231f",750),txt(1290,535,"$17.05",14,"#087f5b",800),pill(1034,578,"DRAFT ONLY","gray"),txt(1012,887,"Sample rendering · no PDF was created",10,"#7a8880",450),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

def profile():
    p=shell("Shop Profile","Shop profile","Control your shop identity and what customers can see.")
    p += [rect(270,211,695,710),card_title(294,244,"Shop identity","Owner-managed details and profile visibility."),rect(294,275,77,77,"#f4faf5",17,"#91b7a0"),txt(322,324,"＋",23,"#087f5b",700),txt(390,301,"Northstar Market",17,"#17231f",750),txt(390,324,"Independent retail · sample profile",10,"#66756f",450),button(390,335,"Upload / replace logo",False,156),
          txt(294,395,"SHOP NAME",9,"#66756f",700),rect(294,409,652,40),txt(309,435,"Northstar Market",11,"#17231f",500),
          txt(294,477,"ADDRESS",9,"#66756f",700),rect(294,491,652,40),txt(309,517,"18 Cedar Lane, Sample District",11,"#17231f",500),
          txt(294,559,"PHONE",9,"#66756f",700),rect(294,573,315,40),txt(309,599,"+1 555 010 2040",11,"#17231f",500),txt(631,559,"MAP LINK",9,"#66756f",700),rect(631,573,315,40),txt(645,599,"maps.example.test/northstar",10,"#17231f",500),
          rect(294,644,652,92,"#eef6fb",13,"#dcebf3"),txt(312,674,"LOCATION PRIVACY",10,"#405d6b",800),txt(312,700,"A text address is not a verified map pin. Confirm the map link before publishing.",10,"#405d6b",450),
          button(294,773,"Save profile",True,147),rect(988,211,422,710),card_title(1012,244,"Public shop preview"),rect(1012,278,374,234,"#e8f1e8",14,"#dce7dc"),
          '<path d="M1013 358 C1090 370 1120 325 1185 347 S1290 360 1385 326M1015 455 C1080 432 1144 471 1205 447 S1305 465 1385 430" fill="none" stroke="#c8dcc9" stroke-width="13"/>',
          '<path d="M1090 280L1115 512M1200 280L1230 512M1320 280L1292 512" stroke="#fff" stroke-width="12"/>',
          '<path d="M1228 334c-13 0-23 10-23 23 0 19 23 41 23 41s23-22 23-41c0-13-10-23-23-23z" fill="#09865e"/><circle cx="1228" cy="357" r="7" fill="white"/>',
          pill(1027,292,"ILLUSTRATIVE MAP","gray"),card_title(1012,553,"Visibility controls"),txt(1012,592,"☑  Show shop name and contact details",10,"#17231f",600),txt(1012,619,"☐  Show selected products",10,"#17231f",600),txt(1030,640,"Private balances and exact quantities stay hidden.",9,"#66756f",400),
          rect(1012,667,374,178,"#ffffff",13,"#e2e8e3"),rect(1031,691,78,78,"#f6f8f5",7,"#dce5dd"),txt(1047,738,"QR",18,"#073b32",800),txt(1126,706,"Shop QR preview",11,"#17231f",700),txt(1126,730,"Illustrative only",9,"#66756f",450),txt(1126,750,"Not a working destination",9,"#66756f",450),button(1126,778,"Preview page",False,151),txt(270,945,"Illustrative interface · synthetic data only",9,"#88948d",450)]
    return "".join(p)+"</svg>"

RENDERERS={"Overview":overview,"Inventory":inventory,"Products":products,"Purchases":purchases,"Sales & Profit":sales,"Expenses":expenses,"Invoice Draft":invoice,"Shop Profile":profile}
for slug,name,_,subtitle in SCREENS:
    svg=RENDERERS[name]()
    svg_path=OUT/f"{slug}.svg"
    png_path=OUT/f"{slug}.png"
    svg_path.write_text(svg,encoding="utf-8")
    subprocess.run(["inkscape", str(svg_path), f"--export-filename={png_path}", f"--export-width={W}", f"--export-height={H}"],check=True,stdout=subprocess.DEVNULL)
    print(f"created {png_path.name}: {W}x{H}")
