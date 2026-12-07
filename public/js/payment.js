(function () {
  // Hitung mundur batas waktu pembayaran.
  var countdown = document.getElementById('countdown');
  if (countdown) {
    var deadline = Number(countdown.dataset.deadline);
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var tick = function () {
      var left = Math.max(0, deadline - Date.now());
      var s = Math.floor(left / 1000);
      countdown.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
      if (left <= 0) {
        window.clearInterval(timer);
        window.location.reload();
      }
    };
    var timer = window.setInterval(tick, 1000);
    tick();
  }

  var cfg = document.getElementById('pay-config');
  var button = document.getElementById('pay-button');
  if (!cfg || !button) return;
  var message = document.getElementById('pay-message');

  function say(text) {
    message.textContent = text;
    message.hidden = false;
  }

  // Tarik status terbaru dari Midtrans lewat server, lalu muat ulang halaman.
  function syncAndReload() {
    say('Memeriksa status pembayaran...');
    fetch(cfg.dataset.syncUrl, { method: 'POST', credentials: 'same-origin' })
      .catch(function () { /* status akan tetap diperbarui lewat notifikasi Midtrans */ })
      .then(function () { window.location.href = cfg.dataset.nextUrl; });
  }

  button.addEventListener('click', function () {
    if (!window.snap) {
      say('Modul pembayaran belum siap. Muat ulang halaman lalu coba lagi.');
      return;
    }
    window.snap.pay(cfg.dataset.token, {
      onSuccess: syncAndReload,
      onPending: syncAndReload,
      onError: function () { say('Pembayaran gagal diproses. Silakan coba lagi.'); },
      onClose: function () { say('Jendela pembayaran ditutup. Anda dapat melanjutkan kapan saja sebelum batas waktu.'); }
    });
  });
})();
