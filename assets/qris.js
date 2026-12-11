/* QRIS Evanthe
   ---------------------------------------------------------------------
   PAYLOAD = isi QRIS statis fal (ZIELL.CO, GAMING), hasil scan gambar
   img/qris-statis.png. Kalau ganti QRIS, scan gambar barunya lalu tempel
   teksnya di sini.

   QRIS.withAmount(n) bikin versi QR yang nominalnya sudah terisi
   (tag 54 + kode CRC baru), jadi pemain tidak perlu ketik nominal.
   Uangnya tetap masuk ke merchant yang sama. */
var QRIS = (function(){
  var PAYLOAD = "00020101021126610014COM.GO-JEK.WWW01189360091439615316670210G9615316670303UMI51440014ID.CO.QRIS.WWW0215ID10264855793730303UMI5204581653033605802ID5916Ziell.co, Gaming6006MALANG61056514662070703A0163049E39";

  function crc16(s){
    var c = 0xFFFF;
    for (var i = 0; i < s.length; i++){
      c ^= s.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return ("000" + c.toString(16).toUpperCase()).slice(-4);
  }
  function pad2(n){ return (n < 10 ? "0" : "") + n; }

  /* pecah jadi daftar [tag, nilai] */
  function parse(p){
    var out = [], i = 0;
    while (i < p.length){
      var tag = p.substr(i, 2), len = parseInt(p.substr(i + 2, 2), 10);
      out.push([tag, p.substr(i + 4, len)]); i += 4 + len;
    }
    return out;
  }
  function build(list){
    var s = list.map(function(t){ return t[0] + pad2(t[1].length) + t[1]; }).join("") + "6304";
    return s + crc16(s);
  }

  function withAmount(amount){
    var list = parse(PAYLOAD).filter(function(t){ return t[0] !== "63" && t[0] !== "54"; });
    var amt = String(Math.round(amount));
    list.forEach(function(t){ if (t[0] === "01") t[1] = "12"; });   // 12 = QR dinamis (nominal terisi)
    var at = 0;
    for (var i = 0; i < list.length; i++) if (list[i][0] < "54") at = i + 1;
    list.splice(at, 0, ["54", amt]);
    return build(list);
  }
  function valid(p){ return p.slice(-4) === crc16(p.slice(0, -4)); }

  return { payload: PAYLOAD, withAmount: withAmount, crc16: crc16, valid: valid,
           merchant: "ZIELL.CO, GAMING", nmid: "ID1026485579373" };
})();
if (typeof module !== "undefined") module.exports = QRIS;
