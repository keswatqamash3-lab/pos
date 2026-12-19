// بيانات أولية مأخوذة من supabase/seed.sql (عينة)
window.SEED = {
"settings": {
"id": 1,
"company_name": "كسوة قماش",
"company_name_en": "Kiswat Qmash",
"vat_number": "300000000000003",
"cr_number": "1010000000",
"address": "الرياض - شارع الإمام الشافعي",
"phone": "0500000000",
"invoice_footer": "شكراً لتسوقكم من كسوة قماش — الاستبدال خلال 7 أيام بالفاتورة، والأقمشة المقصوصة لا ترد.",
"vat_rate": 15.0,
"allow_negative_stock": false,
"cashier_max_discount_pct": 10.0
},
"branches": [
{
"id": "1c4606a0-2351-41b5-9fe1-fbf7e3889435",
"code": "MZN",
"name": "محل المزيني للأقمشة",
"city": "الرياض",
"address": "شارع الإمام الشافعي",
"phone": "0500000006",
"active": true
},
{
"id": "c08c15c7-a44c-4bc3-9ca3-2f81b9e54d1f",
"code": "NRJ",
"name": "فرع النرجس",
"city": "الرياض",
"address": "حي النرجس",
"phone": "0500000004",
"active": true
},
{
"id": "d67ed46f-a4a9-4976-aa2d-9fe1fb4eac5f",
"code": "NSM",
"name": "فرع النسيم - سوق حجاب",
"city": "الرياض",
"address": "حي النسيم - سوق حجاب",
"phone": "0500000003",
"active": true
},
{
"id": "9a026016-c289-4614-b619-27a34120697e",
"code": "QSM",
"name": "فرع القصيم",
"city": "القصيم",
"address": "القصيم",
"phone": "0500000005",
"active": true
},
{
"id": "467cfb52-4457-485c-97e0-7a7ee1232cec",
"code": "SLM1",
"name": "فرع السلام 1",
"city": "الرياض",
"address": "حي السلام - شارع الإمام الشافعي",
"phone": "0500000001",
"active": true
},
{
"id": "13160bff-b684-4690-8184-2bd59fd0891e",
"code": "SLM2",
"name": "فرع السلام 2",
"city": "الرياض",
"address": "حي السلام - شارع الإمام الشافعي",
"phone": "0500000002",
"active": true
}
],
"warehouses": [
{
"id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"code": "MAIN",
"name": "المستودع الرئيسي",
"branch_id": null,
"active": true
},
{
"id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"code": "WH-MZN",
"name": "مستودع محل المزيني للأقمشة",
"branch_id": "1c4606a0-2351-41b5-9fe1-fbf7e3889435",
"active": true
},
{
"id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"code": "WH-NRJ",
"name": "مستودع فرع النرجس",
"branch_id": "c08c15c7-a44c-4bc3-9ca3-2f81b9e54d1f",
"active": true
},
{
"id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"code": "WH-NSM",
"name": "مستودع فرع النسيم - سوق حجاب",
"branch_id": "d67ed46f-a4a9-4976-aa2d-9fe1fb4eac5f",
"active": true
},
{
"id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"code": "WH-QSM",
"name": "مستودع فرع القصيم",
"branch_id": "9a026016-c289-4614-b619-27a34120697e",
"active": true
},
{
"id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"code": "WH-SLM1",
"name": "مستودع فرع السلام 1",
"branch_id": "467cfb52-4457-485c-97e0-7a7ee1232cec",
"active": true
},
{
"id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"code": "WH-SLM2",
"name": "مستودع فرع السلام 2",
"branch_id": "13160bff-b684-4690-8184-2bd59fd0891e",
"active": true
}
],
"products": [
{
"id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"sku": "ACC-001",
"barcode": "6281234000224",
"name": "حقيبة جلال صلاة قماش",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 11.96,
"price": 25.0,
"active": true
},
{
"id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"sku": "ACC-002",
"barcode": "6281234000231",
"name": "سبحة كريستال 33 حبة",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 14.35,
"price": 30.0,
"active": true
},
{
"id": "35581f60-20fe-4eb7-aa88-081e65589019",
"sku": "ACC-003",
"barcode": "6281234000248",
"name": "سبحة خشب",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 7.17,
"price": 15.0,
"active": true
},
{
"id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"sku": "ACC-004",
"barcode": "6281234000255",
"name": "علبة مخمل للسبحة",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 9.57,
"price": 20.0,
"active": true
},
{
"id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"sku": "ACC-005",
"barcode": "6281234000262",
"name": "شريط دانتيل للتطريز",
"category": "إكسسوارات",
"unit": "متر",
"cost": 2.39,
"price": 5.0,
"active": true
},
{
"id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"sku": "ACC-006",
"barcode": "6281234000279",
"name": "خيط تطريز ذهبي",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 5.74,
"price": 12.0,
"active": true
},
{
"id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"sku": "ACC-007",
"barcode": "6281234000286",
"name": "كيس هدايا مطبوع",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 2.39,
"price": 5.0,
"active": true
},
{
"id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"sku": "ACC-008",
"barcode": "6281234000293",
"name": "مشبك جلال صلاة",
"category": "إكسسوارات",
"unit": "قطعة",
"cost": 4.78,
"price": 10.0,
"active": true
},
{
"id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"sku": "ACC-009",
"barcode": "6281234000309",
"name": "كرتون أكياس تغليف (100 كيس)",
"category": "إكسسوارات",
"unit": "كرتون",
"cost": 21.52,
"price": 45.0,
"active": true
},
{
"id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"sku": "BOX-001",
"barcode": "6281234000200",
"name": "بوكس هدية صغير: طقم + سجادة",
"category": "بوكسات هدايا",
"unit": "قطعة",
"cost": 95.17,
"price": 199.0,
"active": true
},
{
"id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"sku": "BOX-002",
"barcode": "6281234000217",
"name": "بوكس هدية كبير: 3 أطقم + 3 سجادات",
"category": "بوكسات هدايا",
"unit": "قطعة",
"cost": 262.57,
"price": 549.0,
"active": true
},
{
"id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"sku": "FAB-001",
"barcode": "6281234000019",
"name": "تفتة روسي",
"category": "أقمشة",
"unit": "متر",
"cost": 19.13,
"price": 40.0,
"active": true
},
{
"id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"sku": "FAB-002",
"barcode": "6281234000026",
"name": "حرير جاكار",
"category": "أقمشة",
"unit": "متر",
"cost": 38.26,
"price": 80.0,
"active": true
},
{
"id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"sku": "FAB-003",
"barcode": "6281234000033",
"name": "دانتيل اندنوسي",
"category": "أقمشة",
"unit": "متر",
"cost": 19.13,
"price": 40.0,
"active": true
},
{
"id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"sku": "FAB-004",
"barcode": "6281234000040",
"name": "قطن كويتي",
"category": "أقمشة",
"unit": "متر",
"cost": 14.35,
"price": 30.0,
"active": true
},
{
"id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"sku": "FAB-005",
"barcode": "6281234000057",
"name": "لنن سادة ثقيل",
"category": "أقمشة",
"unit": "متر",
"cost": 14.35,
"price": 30.0,
"active": true
},
{
"id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"sku": "FAB-006",
"barcode": "6281234000064",
"name": "كريب عباية صالونا كوري",
"category": "أقمشة",
"unit": "متر",
"cost": 22.96,
"price": 48.0,
"active": true
},
{
"id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"sku": "FAB-007",
"barcode": "6281234000071",
"name": "كريب ملكي اندنوسي",
"category": "أقمشة",
"unit": "متر",
"cost": 26.3,
"price": 55.0,
"active": true
},
{
"id": "b987387b-66fa-4542-9157-6c844d3c4157",
"sku": "FAB-008",
"barcode": "6281234000088",
"name": "لنن هندي",
"category": "أقمشة",
"unit": "متر",
"cost": 21.52,
"price": 45.0,
"active": true
},
{
"id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"sku": "FAB-009",
"barcode": "6281234000095",
"name": "مخمل سادة",
"category": "أقمشة",
"unit": "متر",
"cost": 16.74,
"price": 35.0,
"active": true
},
{
"id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"sku": "FAB-010",
"barcode": "6281234000101",
"name": "شيفون أوبل",
"category": "أقمشة",
"unit": "متر",
"cost": 18.17,
"price": 38.0,
"active": true
},
{
"id": "63965bb7-459e-457a-b187-1449de5708b4",
"sku": "PRS-001",
"barcode": "6281234000118",
"name": "جلال صلاة مربع عنابي",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 57.39,
"price": 120.0,
"active": true
},
{
"id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"sku": "PRS-002",
"barcode": "6281234000125",
"name": "جلال صلاة مربع زيتي",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 57.39,
"price": 120.0,
"active": true
},
{
"id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"sku": "PRS-003",
"barcode": "6281234000132",
"name": "جلال صلاة مربع بيج",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 57.39,
"price": 120.0,
"active": true
},
{
"id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"sku": "PRS-004",
"barcode": "6281234000149",
"name": "جلال صلاة مفصل عنابي",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 64.57,
"price": 135.0,
"active": true
},
{
"id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"sku": "PRS-005",
"barcode": "6281234000156",
"name": "جلال صلاة مفصل زيتي",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 64.57,
"price": 135.0,
"active": true
},
{
"id": "43d95f88-60f2-44f0-aee0-df128066d076",
"sku": "PRS-006",
"barcode": "6281234000163",
"name": "جلال صلاة مفصل بيج",
"category": "أطقم صلاة",
"unit": "طقم",
"cost": 64.57,
"price": 135.0,
"active": true
},
{
"id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"sku": "RUG-001",
"barcode": "6281234000170",
"name": "سجادة صلاة مخمل",
"category": "سجاد",
"unit": "قطعة",
"cost": 31.09,
"price": 65.0,
"active": true
},
{
"id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"sku": "RUG-002",
"barcode": "6281234000187",
"name": "سجادة صلاة سميكة",
"category": "سجاد",
"unit": "قطعة",
"cost": 40.65,
"price": 85.0,
"active": true
},
{
"id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"sku": "RUG-003",
"barcode": "6281234000194",
"name": "سجادة أطفال",
"category": "سجاد",
"unit": "قطعة",
"cost": 16.74,
"price": 35.0,
"active": true
}
],
"stock": [
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 109.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 113.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 114.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 92.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 130.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 93.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 103.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 94.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 111.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 111.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 24.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 29.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 16.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 28.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 30.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 18.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 18.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 13.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 14.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 9.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 10.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 28.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 24.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 22.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 20.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 25.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 37.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 24.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 28.0
},
{
"warehouse_id": "75b03219-958e-42f7-931c-fcbfd9e1b8c1",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 24.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 85.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 128.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 103.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 106.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 91.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 139.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 118.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 98.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 97.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 101.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 19.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 21.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 25.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 15.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 20.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 29.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 16.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 23.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 19.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 12.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 10.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 27.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 31.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 37.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 40.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 28.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 23.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 33.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 20.0
},
{
"warehouse_id": "7c410c47-962e-4ed4-9407-f55882f0dd18",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 22.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 108.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 127.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 97.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 95.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 96.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 92.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 107.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 136.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 139.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 104.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 22.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 27.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 25.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 30.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 21.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 22.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 14.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 12.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 23.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 9.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 11.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 30.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 36.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 25.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 21.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 29.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 32.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 24.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 25.0
},
{
"warehouse_id": "8e1c8901-1893-4fb9-a3cb-f0220a654512",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 28.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 107.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 107.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 98.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 134.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 122.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 88.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 135.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 118.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 110.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 92.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 15.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 19.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 16.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 25.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 25.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 18.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 15.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 20.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 24.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 6.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 7.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 33.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 27.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 39.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 27.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 22.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 33.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 22.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 27.0
},
{
"warehouse_id": "8fff0823-e7fe-4b93-92ea-8424fc05965b",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 31.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 130.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 119.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 112.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 108.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 127.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 139.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 128.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 132.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 126.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 111.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 29.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 26.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 28.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 23.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 30.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 23.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 23.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 13.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 24.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 9.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 8.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 30.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 24.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 36.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 30.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 34.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 29.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 32.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 34.0
},
{
"warehouse_id": "c14e4550-814c-4c61-90ee-88834a2873f7",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 40.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 98.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 99.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 123.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 126.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 130.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 87.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 110.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 85.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 99.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 139.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 30.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 29.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 19.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 24.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 19.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 29.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 17.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 18.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 13.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 10.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 8.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 40.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 40.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 34.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 32.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 29.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 33.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 33.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 22.0
},
{
"warehouse_id": "f90068b5-1ead-4f7f-9ef8-cc9e59cb729b",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 35.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "2a8b95ad-a6b2-4482-a386-62fc3ddfbecc",
"qty": 376.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "e453ffb8-9699-4078-8d7f-327964652ca7",
"qty": 440.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "bed8ca12-2caa-4772-b3d6-02515492ef64",
"qty": 348.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "85c37c4d-0cc2-4b74-8537-aef4062e1545",
"qty": 456.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "e57fb801-f169-4e7a-a5ef-cef538e5a293",
"qty": 560.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "e2b1b2ae-6ab6-45ad-8326-e2a199142b95",
"qty": 444.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "381e65d1-ddb9-44c3-9b13-e95feb9d7150",
"qty": 348.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "b987387b-66fa-4542-9157-6c844d3c4157",
"qty": 396.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "b3acf8a6-afc6-47dd-81e9-faa8fbe46128",
"qty": 432.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "c54ac96e-d6d4-4d6c-b7bb-b9a5942557f8",
"qty": 396.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "63965bb7-459e-457a-b187-1449de5708b4",
"qty": 84.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "cf6dc0af-380d-4b3b-8bc4-1a7a2025eb68",
"qty": 96.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "44decfa0-0e1f-4ed4-97e7-cfa3dbb7ca7f",
"qty": 64.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "83e264b3-9af5-4101-8d2e-e3cef52848ae",
"qty": 88.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "844aee89-2e3e-4fa1-85c8-cd1b9b741769",
"qty": 72.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "43d95f88-60f2-44f0-aee0-df128066d076",
"qty": 100.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "b1e1555d-4d9d-4e01-9e8e-578629757444",
"qty": 96.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "4d7e2e03-728c-4f4e-bce9-7300d2391cb3",
"qty": 52.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "756be08a-053d-45d9-9cc1-5c040ebcd955",
"qty": 80.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "3524538e-443c-4054-89c5-9c6a86e33a4f",
"qty": 28.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "660927a1-ba3a-4397-8b49-fc6cf03ddc94",
"qty": 44.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "e0bca834-97e2-4f18-b993-14f8d35e8c91",
"qty": 88.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "b1b9b650-87c8-4909-8c49-3cf08f71b3c7",
"qty": 88.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "35581f60-20fe-4eb7-aa88-081e65589019",
"qty": 148.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "01455174-eed7-466d-a9d1-fa2c601cffeb",
"qty": 96.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "351345d9-bbf9-40e4-8508-35a3aa5bf882",
"qty": 96.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "8f242cc0-8f30-4dab-8f07-8dbae0139785",
"qty": 136.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "226e0fc7-e5ae-4f21-a35f-864e03a8a45e",
"qty": 160.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "78bbe74d-48b4-4f62-9140-a26e32e7172c",
"qty": 160.0
},
{
"warehouse_id": "fc88d10b-c8b3-4160-b959-0c007a9f3be3",
"product_id": "de7effd1-5240-4a9e-abcc-aa155408ec8f",
"qty": 160.0
}
],
"suppliers": [
{
"id": "58ae5325-a103-49bc-930b-885eba3a011a",
"name": "شركة الحرير الشرقي للتجارة (عينة)",
"vat_number": "300000000200003",
"phone": "0120000002",
"city": "جدة",
"balance": 0.0
},
{
"id": "0f6ad501-dd84-49b7-8e8b-ac2819698f5b",
"name": "مصنع النسيج الحديث (عينة)",
"vat_number": "300000000100003",
"phone": "0110000001",
"city": "الرياض",
"balance": 0.0
},
{
"id": "fdfb1613-0a73-4c3e-822a-75b182969c3b",
"name": "مؤسسة السجاد الذهبي (عينة)",
"vat_number": "300000000300003",
"phone": "0130000003",
"city": "الدمام",
"balance": 0.0
}
],
"accounts": [
{
"code": "1000",
"name": "الأصول",
"type": "asset",
"parent_code": null
},
{
"code": "1110",
"name": "الصندوق",
"type": "asset",
"parent_code": "1000"
},
{
"code": "1120",
"name": "البنك",
"type": "asset",
"parent_code": "1000"
},
{
"code": "1130",
"name": "مدى/شبكة",
"type": "asset",
"parent_code": "1000"
},
{
"code": "1140",
"name": "تحويلات بنكية",
"type": "asset",
"parent_code": "1000"
},
{
"code": "1200",
"name": "المخزون",
"type": "asset",
"parent_code": "1000"
},
{
"code": "1300",
"name": "ضريبة القيمة المضافة - مدخلات",
"type": "asset",
"parent_code": "1000"
},
{
"code": "2000",
"name": "الالتزامات",
"type": "liability",
"parent_code": null
},
{
"code": "2100",
"name": "الموردون",
"type": "liability",
"parent_code": "2000"
},
{
"code": "2200",
"name": "ضريبة القيمة المضافة - مخرجات",
"type": "liability",
"parent_code": "2000"
},
{
"code": "2300",
"name": "عمولات مستحقة",
"type": "liability",
"parent_code": "2000"
},
{
"code": "3000",
"name": "حقوق الملكية",
"type": "equity",
"parent_code": null
},
{
"code": "3100",
"name": "رأس المال",
"type": "equity",
"parent_code": "3000"
},
{
"code": "4000",
"name": "الإيرادات",
"type": "revenue",
"parent_code": null
},
{
"code": "4100",
"name": "المبيعات",
"type": "revenue",
"parent_code": "4000"
},
{
"code": "4200",
"name": "مردودات المبيعات",
"type": "revenue",
"parent_code": "4000"
},
{
"code": "5000",
"name": "المصروفات والتكاليف",
"type": "expense",
"parent_code": null
},
{
"code": "5100",
"name": "تكلفة البضاعة المباعة",
"type": "expense",
"parent_code": "5000"
},
{
"code": "5200",
"name": "عمولات البائعين",
"type": "expense",
"parent_code": "5000"
},
{
"code": "5300",
"name": "مصروفات تشغيلية",
"type": "expense",
"parent_code": "5000"
},
{
"code": "5301",
"name": "مصروف إيجار",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5302",
"name": "مصروف كهرباء",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5303",
"name": "مصروف رواتب",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5304",
"name": "مصروف ضيافة",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5305",
"name": "مصروف نقل وشحن",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5306",
"name": "مصروف صيانة",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5307",
"name": "مصروف تسويق",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5308",
"name": "مصروفات أخرى",
"type": "expense",
"parent_code": "5300"
},
{
"code": "5400",
"name": "فروقات الصندوق",
"type": "expense",
"parent_code": "5000"
}
],
"expense_categories": [
{
"id": "5b7ead48-de4d-497e-b432-96362eb8d562",
"name": "إيجار",
"account_code": "5301"
},
{
"id": "e91f3c38-57c6-4a34-8bc8-9c70956a7cc8",
"name": "كهرباء",
"account_code": "5302"
},
{
"id": "916baed9-ef96-4bef-84d6-b84043b1c3fb",
"name": "رواتب",
"account_code": "5303"
},
{
"id": "f481d955-9086-41cc-9615-3c5f1ff02abf",
"name": "ضيافة",
"account_code": "5304"
},
{
"id": "a7b5056c-15df-4f18-8b01-c651d5eae711",
"name": "نقل وشحن",
"account_code": "5305"
},
{
"id": "f4d7a0ad-f01e-4a3e-af3d-58107501f3a2",
"name": "صيانة",
"account_code": "5306"
},
{
"id": "3b8a10cd-e778-45d5-a72a-46d8c1dd4b54",
"name": "تسويق",
"account_code": "5307"
},
{
"id": "20e78b47-75af-4f01-a104-b7f990b7bb35",
"name": "أخرى",
"account_code": "5308"
}
]
};
window.SEED.payment_methods = [{"code": "cash", "name": "نقداً", "kind": "cash", "account_code": "1110", "active": true, "sort": 1}, {"code": "mada", "name": "مدى", "kind": "card", "account_code": "1130", "active": true, "sort": 2}, {"code": "visa", "name": "فيزا", "kind": "card", "account_code": "1130", "active": true, "sort": 3}, {"code": "mastercard", "name": "ماستركارد", "kind": "card", "account_code": "1130", "active": true, "sort": 4}, {"code": "amex", "name": "أمريكان إكسبريس", "kind": "card", "account_code": "1130", "active": false, "sort": 5}, {"code": "transfer", "name": "تحويل بنكي", "kind": "transfer", "account_code": "1140", "active": true, "sort": 6}, {"code": "stcpay", "name": "STC Pay", "kind": "wallet", "account_code": "1150", "active": false, "sort": 7}, {"code": "tabby", "name": "تابي", "kind": "installment", "account_code": "1150", "active": false, "sort": 8}, {"code": "tamara", "name": "تمارا", "kind": "installment", "account_code": "1150", "active": false, "sort": 9}];
window.SEED.accounts.splice(window.SEED.accounts.findIndex(a => a.code === '1200'), 0, { code: '1150', name: 'محافظ إلكترونية وتقسيط', type: 'asset', parent_code: '1000' });
window.SEED.accounts.splice(window.SEED.accounts.findIndex(a => a.code === '1200'), 0, { code: '1160', name: 'نقد مسلّم للإدارة', type: 'asset', parent_code: '1000' });
window.SEED.accounts.splice(window.SEED.accounts.findIndex(a => a.code === '4000'), 0, { code: '3200', name: 'مسحوبات المالك', type: 'equity', parent_code: '3000' });
