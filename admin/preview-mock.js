/* PREVIEW ONLY: data palsu, tidak menyentuh server. */
var SUPA = (function(){
  var now = Date.now(), iso = function(m){ return new Date(now - m * 60000).toISOString(); };
  var orders = [
    { id:"EV-PK7Q2M", status:"pending", nick:"MinaBlossom", item_name:"Starfall", amount:110000, amount_rm:25, cur:"rm", product:"starfall",
      items:[{nama:"Starfall",qty:1}], proof:"../img/qris-statis.png", submitted_at:iso(4), created_at:iso(9),
      units:[{sub:"EV-PK7Q2M",mod:"rex500"},{sub:"EV-H3J9KD",mod:"rex500"}] },
    { id:"EV-W4ZB8C", status:"pending", nick:"budi_craft", item_name:"3.200 Rex", amount:98000, cur:"idr", product:"rex3200",
      items:[{nama:"3.200 Rex",qty:1},{nama:"500 Rex",qty:2}], proof:"../img/qris-statis.png", submitted_at:iso(35), created_at:iso(40) },
    { id:"EV-F9NN3T", status:"failed", nick:"Kaito_", item_name:"Battle Pass Premium", amount:79000, cur:"idr", product:"pass",
      items:[{nama:"Battle Pass Premium",qty:1}], proof:"../img/qris-statis.png", panel_result:"Server Minecraft lagi mati atau restart.", submitted_at:iso(130), created_at:iso(140) },
    { id:"EV-Q2RS6V", status:"waiting_proof", nick:"lunaa", item_name:"1.200 Rex", amount:29000, cur:"idr", product:"rex1200", items:[{nama:"1.200 Rex",qty:1}], created_at:iso(200) },
    { id:"EV-A8BC4D", status:"sent", nick:"Rara", item_name:"6.800 Rex", amount:139000, cur:"idr", product:"rex6800", items:[{nama:"6.800 Rex",qty:1}], proof:"../img/qris-statis.png", created_at:iso(900), submitted_at:iso(890) },
    { id:"EV-M5TT2X", status:"sent", nick:"Dimas", item_name:"Starter Bundle", amount:99000, cur:"idr", product:"starter", fulfilled_manually:true, fulfilled_by:"Ayu", fulfilled_at:iso(1500), items:[{nama:"Starter Bundle",qty:1}], created_at:iso(1600) },
    { id:"EV-R7GG9Y", status:"rejected", nick:"anon123", item_name:"500 Rex", amount:15000, cur:"idr", product:"rex500", note:"Nominal di bukti nggak sama.", items:[{nama:"500 Rex",qty:1}], created_at:iso(3000) }
  ];
  var R = {
    login: { token:"preview" },
    list: function(){ return { orders: orders, panel: true, chat_unread: 1 }; },
    chat_list: { chats:[{ id:"CH-ABCDEFGH", nick:"MinaBlossom", admin_unread:1, last_at:iso(3), last:{ sender:"user", body:"Kak, Starfall aku udah bayar ya, ditunggu 🙏" } },
                        { id:"CH-JKLMNPQR", nick:"", closed:true, last_at:iso(600), last:{ sender:"admin", body:"Sama-sama!" } }] },
    chat_get: { chat:{ id:"CH-ABCDEFGH", nick:"MinaBlossom" }, msgs:[{sender:"user",body:"Halo kak",at:iso(10)},{sender:"bot",body:"Admin akan membalas sebentar lagi.",at:iso(10)},{sender:"admin",body:"Halo! Ada yang bisa dibantu?",at:iso(6)},{sender:"user",body:"Kak, Starfall aku udah bayar ya, ditunggu 🙏",at:iso(3)}] },
    starfall_list: { today:"2026-12-15", passes:[{nick:"MinaBlossom",start_date:"2026-12-01",end_date:"2026-12-30",order_id:"EV-ZZ11AA"},{nick:"Rara",start_date:"2026-12-31",end_date:"2027-01-29",order_id:"EV-ZZ22BB"},{nick:"Kaito_",start_date:"2026-11-01",end_date:"2026-11-30",order_id:"EV-ZZ33CC"}] },
    approve: { ok:true, units:2, starfall:{ passes:[{ end_date:"2027-01-14" }] } },
    reject: { ok:true }, fulfill_manual: { ok:true }, starfall_sync: { written:2, added:0 }, vapid:{ key:"AA" }, push_test:{ sent:1 }, chat_reply:{ok:true}, chat_close:{ok:true}
  };
  return { call: function(a, b){ return new Promise(function(res){ setTimeout(function(){ var v = R[a]; res(typeof v === "function" ? v(b) : (v || {})); }, 250); }); } };
})();
