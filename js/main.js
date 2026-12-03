/* Лейла Алиева — лендинг. Мобильное меню + отправка формы. */
(function () {
  'use strict';

  /* ---------- Мобильное меню ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');

  if (burger && nav) {
    burger.addEventListener('click', function () {
      nav.classList.toggle('is-open');
      burger.classList.toggle('is-open');
    });
    // Закрывать меню при клике по ссылке
    nav.addEventListener('click', function (e) {
      if (e.target.classList.contains('nav__link')) {
        nav.classList.remove('is-open');
        burger.classList.remove('is-open');
      }
    });
  }

  var form = document.getElementById('booking-form');
  var status = document.getElementById('form-status');
  var btn = document.getElementById('form-submit');
  var success = document.getElementById('form-success');
  var emailHint = document.getElementById('booking-email');

  if (form) {
    // Страница из кеша может быть старше скрипта и ещё не иметь action.
    var bookingEndpoint = form.getAttribute('action') || 'https://d5dbtdc9ur2hie5kec5i.0ly8ed4d.apigw.yandexcloud.net/booking';
    // Снимаем подсветку ошибки, как только человек начал исправлять поле
    form.addEventListener('input', function (e) {
      if (e.target.classList) e.target.classList.remove('is-invalid');
    });

    // --- Маска телефона ---
    // Российский номер (8…, 7…, или без кода начинается с 9) → автоформат +7 (999) 123-45-67.
    // Номер другой страны (начинается с + и кода ≠ 7) → свободный международный ввод.
    var phoneInput = form.phone;
    if (phoneInput) {
      var prevPhoneDigits = '';
      phoneInput.addEventListener('input', function (e) {
        var isDelete = e.inputType && e.inputType.indexOf('delete') === 0;
        var raw = phoneInput.value;
        var startsPlus = raw.charAt(0) === '+';
        var firstDigit = raw.replace(/\D/g, '').charAt(0);

        // Международный режим: явный + и код страны не российский
        if (startsPlus && firstDigit !== '7') {
          // оставляем + (только в начале), цифры, пробелы, скобки и дефисы; буквы убираем
          var cleaned = raw.replace(/[^\d+\s()\-]/g, '').replace(/(?!^)\+/g, '');
          phoneInput.value = cleaned.slice(0, 20);
          prevPhoneDigits = '';
          return;
        }

        // Российский автоформат
        var digits = raw.replace(/\D/g, '');
        if (digits[0] === '8') digits = '7' + digits.slice(1);
        if (digits && digits[0] !== '7') digits = '7' + digits;
        digits = digits.slice(0, 11); // 7 + 10 цифр

        // Чтобы Backspace не «застревал» на скобке/дефисе — убираем ещё одну цифру
        if (isDelete && digits.length === prevPhoneDigits.length && digits.length > 1) {
          digits = digits.slice(0, -1);
        }
        prevPhoneDigits = digits;
        phoneInput.value = formatPhone(digits);
      });
    }

    // --- Автовыбор формата при клике «Записаться» в блоке цен ---
    var formatSelect = form.format;
    if (emailHint) {
      var emailLink = emailHint.querySelector('a');
      var emailAddress = emailLink.href;
      emailLink.addEventListener('click', function () {
        var lines = ['Здравствуйте! Хочу записаться на консультацию.'];
        var fields = form.elements;
        var name = fields.namedItem('name').value.trim().slice(0, 200);
        var phone = fields.namedItem('phone').value.trim().slice(0, 100);
        var telegram = fields.namedItem('telegram').value.trim().slice(0, 100);
        if (name) lines.push('Имя: ' + name);
        if (phone) lines.push('Телефон: ' + phone);
        if (telegram) lines.push('Telegram: ' + telegram);
        if (formatSelect.value !== 'unknown') {
          lines.push('Формат: ' + formatSelect.options[formatSelect.selectedIndex].text);
        }
        emailLink.href = emailAddress + '&body=' + encodeURIComponent(lines.join('\r\n'));
      });
    }

    var priceButtons = document.querySelectorAll('.price-card__btn[data-format]');
    Array.prototype.forEach.call(priceButtons, function (b) {
      b.addEventListener('click', function () {
        if (formatSelect && b.getAttribute('data-format')) {
          formatSelect.value = b.getAttribute('data-format');
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;

      var nameField = form.name;
      var phoneField = form.phone;
      var tgField = form.telegram;

      var name = nameField.value.trim();
      var phone = phoneField.value.trim();
      var telegram = tgField.value.trim();

      // --- Валидация ---
      // Имя, телефон и Telegram обязательны; в телефоне минимум 10 цифр
      clearInvalid();

      if (!name) {
        return fail(nameField, 'Пожалуйста, укажите имя.');
      }
      if (!phone) {
        return fail(phoneField, 'Пожалуйста, укажите телефон.');
      }
      if (phone.replace(/\D/g, '').length < 10) {
        return fail(phoneField, 'Проверьте номер — кажется, не хватает цифр.');
      }
      if (!telegram) {
        return fail(tgField, 'Пожалуйста, укажите ник в Telegram.');
      }

      // --- Отправка ---
      btn.disabled = true;
      showStatus('Отправляем…', true);

      var payload = {
        name: name,
        phone: phone,
        telegram: telegram,
        format: formatSelect ? formatSelect.options[formatSelect.selectedIndex].text : '',
        _gotcha: form._gotcha ? form._gotcha.value : ''
      };

      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 15000);
      fetch(bookingEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'error',
        signal: controller.signal
      })
        .then(function (response) {
          // После записи в очередь Яндекс возвращает HTTP 200 с пустым телом.
          if (response.status !== 200) throw new Error('Booking was not accepted');
          showSuccess();
        })
        .catch(function () {
          btn.disabled = false;
          showStatus('Не удалось получить подтверждение. Вы можете связаться со мной по почте.', false);
        })
        .finally(function () { clearTimeout(timer); });
    });
    btn.disabled = false;
  }

  // Прячем кнопку и красиво показываем сообщение об успехе
  function showSuccess() {
    clearStatus();
    if (emailHint) emailHint.hidden = true;
    if (btn) {
      btn.classList.add('is-hidden');
      btn.disabled = true;
    }
    if (success) {
      success.hidden = false;
      // следующий кадр — чтобы анимация запустилась
      requestAnimationFrame(function () { success.classList.add('show'); });
    }
    if (form) {
      // оставляем заполненные поля видимыми, но блокируем повторную отправку
      Array.prototype.forEach.call(form.querySelectorAll('input'), function (i) { i.disabled = true; });
    }
  }

  function fail(field, message) {
    markInvalid(field);
    if (field && field.focus) field.focus();
    showStatus(message, false);
  }
  // Собираем строку вида +7 (999) 123-45-67 из набора цифр (начинается с 7)
  function formatPhone(digits) {
    if (!digits) return '';
    var d = digits.slice(1); // цифры после кода страны 7, максимум 10
    var s = '+7';
    if (d.length) s += ' (' + d.slice(0, 3);
    if (d.length >= 3) s += ')';
    if (d.length > 3) s += ' ' + d.slice(3, 6);
    if (d.length > 6) s += '-' + d.slice(6, 8);
    if (d.length > 8) s += '-' + d.slice(8, 10);
    return s;
  }

  function markInvalid(field) { if (field && field.classList) field.classList.add('is-invalid'); }
  function clearInvalid() {
    if (!form) return;
    Array.prototype.forEach.call(form.querySelectorAll('.is-invalid'), function (el) {
      el.classList.remove('is-invalid');
    });
  }

  function showStatus(message, ok) {
    if (!status) return;
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('is-ok', !!ok);
    status.classList.toggle('is-err', !ok);
  }
  function clearStatus() {
    if (!status) return;
    status.hidden = true;
    status.textContent = '';
    status.classList.remove('is-ok', 'is-err');
  }
})();
