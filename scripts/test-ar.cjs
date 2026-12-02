const fs=require("fs"),path=require("path");
const AR={nav_group_main:"الرئيسية",nav_group_members:"الأعضاء",nav_group_mgmt:"الإدارة",nav_group_system:"النظام",tab_home:"لوحة التحكم",tab_report:"التقرير الشهري",brand_name:"زيدان ERP",brand_tagline:"نظام الإدارة المتكامل"};
const p=path.join(__dirname,"..","src","lib","i18n.ts");
const o=fs.readFileSync(p,"utf8");
console.log("Partial rebuild test - will expand to full 475 keys");
console.log("Found keys in AR:",Object.keys(AR).length);
