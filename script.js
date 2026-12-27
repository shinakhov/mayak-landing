(function () {
  "use strict";

  var LEAD_ENDPOINT = "https://mhtrqfafavbvkrvxvxhx.supabase.co/functions/v1/lead";

  var HOUSES = {
    navigator: { name: "Штурман", price: 6900, capacity: 2 },
    keeper: { name: "Смотритель", price: 9400, capacity: 4 },
    captain: { name: "Хозяин маяка", price: 14500, capacity: 6 }
  };

  function $(id) { return document.getElementById(id); }

  var state = { house: "navigator" };
  var cards = Array.prototype.slice.call(document.querySelectorAll(".house-card"));
  var form = $("booking-form");
  var successPanel = $("success-panel");
  var successSummary = $("success-summary");
  var newRequestBtn = $("new-request");
  var submitBtn = $("submit-btn");
  var formStatus = $("form-status");

  var checkin = $("checkin");
  var checkout = $("checkout");
  var guests = $("guests");
  var nameInput = $("name");
  var contactInput = $("contact");

  var errCheckin = $("err-checkin");
  var errCheckout = $("err-checkout");
  var errGuests = $("err-guests");
  var errName = $("err-name");
  var errContact = $("err-contact");

  var choiceName = $("choice-name");
  var choicePrice = $("choice-price");
  var guestsHint = $("guests-hint");
  var totalLine = $("total-line");

  var fields = [
    [checkin, errCheckin],
    [checkout, errCheckout],
    [guests, errGuests],
    [nameInput, errName],
    [contactInput, errContact]
  ];

  function plural(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function money(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  function iso(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1);
    var d = String(date.getDate());
    return y + "-" + (m.length < 2 ? "0" + m : m) + "-" + (d.length < 2 ? "0" + d : d);
  }

  function parseIso(value) {
    if (!value) return null;
    var parts = value.split("-");
    if (parts.length !== 3) return null;
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function nightsCount() {
    var a = parseIso(checkin.value);
    var b = parseIso(checkout.value);
    if (!a || !b) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function formatDate(value) {
    var d = parseIso(value);
    if (!d) return "";
    var months = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
    return d.getDate() + " " + months[d.getMonth()];
  }

  function setError(input, errorEl, message) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  function clearErrors() {
    fields.forEach(function (pair) { setError(pair[0], pair[1], ""); });
    formStatus.textContent = "";
  }

  function refresh() {
    var house = HOUSES[state.house];

    cards.forEach(function (card) {
      var active = card.getAttribute("data-house") === state.house;
      card.setAttribute("aria-pressed", active ? "true" : "false");
      var pick = card.querySelector(".house-pick");
      if (pick) pick.textContent = active ? "Выбран" : "Выбрать";
    });

    choiceName.textContent = house.name;
    choicePrice.textContent = money(house.price) + " ₽ за ночь · до " + house.capacity + " гостей";
    guests.max = String(house.capacity);
    guestsHint.textContent = "В доме «" + house.name + "» — до " + house.capacity + " гостей";

    var n = nightsCount();
    if (checkin.value && checkout.value && n !== null && n <= 0) {
      totalLine.textContent = "Дата выезда должна быть позже даты заезда";
    } else if (n !== null && n > 0) {
      totalLine.textContent = n + " " + plural(n, "ночь", "ночи", "ночей") + " × " + money(house.price) + " ₽ = " + money(n * house.price) + " ₽";
    } else {
      totalLine.textContent = "Выберите даты — покажем стоимость";
    }
  }

  function setMinDates() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    checkin.min = iso(today);
    var out = new Date(today.getTime());
    out.setDate(out.getDate() + 1);
    checkout.min = iso(out);
  }

  cards.forEach(function (card) {
    card.addEventListener("click", function () {
      var id = card.getAttribute("data-house");
      if (HOUSES[id]) {
        state.house = id;
        clearErrors();
        refresh();
      }
    });
  });

  checkin.addEventListener("change", function () {
    var start = parseIso(checkin.value);
    var minOut = null;
    if (start) {
      minOut = new Date(start.getTime());
      minOut.setDate(minOut.getDate() + 1);
    } else {
      minOut = new Date();
      minOut.setHours(0, 0, 0, 0);
      minOut.setDate(minOut.getDate() + 1);
    }
    checkout.min = iso(minOut);
    refresh();
  });

  checkout.addEventListener("change", refresh);
  guests.addEventListener("input", refresh);

  function validate() {
    clearErrors();
    var firstInvalid = null;

    function fail(input, errorEl, message) {
      setError(input, errorEl, message);
      if (!firstInvalid) firstInvalid = input;
    }

    var nightCount = nightsCount();
    var house = HOUSES[state.house];

    if (!checkin.value) {
      fail(checkin, errCheckin, "Выберите дату заезда.");
    }
    if (!checkout.value) {
      fail(checkout, errCheckout, "Выберите дату выезда.");
    } else if (checkin.value && nightCount !== null && nightCount <= 0) {
      fail(checkout, errCheckout, "Дата выезда должна быть позже даты заезда.");
    }

    var g = Number(guests.value);
    if (guests.value === "" || !isFinite(g) || g < 1) {
      fail(guests, errGuests, "Укажите число гостей — хотя бы одного.");
    } else if (g % 1 !== 0) {
      fail(guests, errGuests, "Число гостей должно быть целым.");
    } else if (g > house.capacity) {
      fail(guests, errGuests, "В доме «" + house.name + "» помещается не больше " + house.capacity + " гостей. Уменьшите число гостей или выберите другой дом.");
    }

    if (nameInput.value.trim().length < 2) {
      fail(nameInput, errName, "Напишите, как к вам обращаться.");
    }
    if (contactInput.value.trim().length < 5) {
      fail(contactInput, errContact, "Оставьте телефон или ник в Telegram — мы свяжемся с вами.");
    }

    if (!firstInvalid && (nightCount === null || nightCount <= 0)) {
      fail(checkout, errCheckout, "Проверьте даты: выезд должен быть позже заезда.");
    }

    if (firstInvalid) {
      formStatus.textContent = "Проверьте выделенные поля.";
      firstInvalid.focus();
      return null;
    }

    return { nights: nightCount, guests: g, total: nightCount * house.price };
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = validate();
    if (!data) return;

    var house = HOUSES[state.house];
    var payload = {
      house: house.name,
      checkin: checkin.value,
      checkout: checkout.value,
      guests: data.guests,
      name: nameInput.value.trim(),
      contact: contactInput.value.trim(),
      total: data.total
    };

    if (!LEAD_ENDPOINT) {
      formStatus.textContent = "Форма ещё не подключена к базе. Попробуйте позже.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Отправляем…";

    fetch(LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      successSummary.textContent = house.name + " · " + formatDate(checkin.value) + " — " + formatDate(checkout.value) + " · " + data.nights + " " + plural(data.nights, "ночь", "ночи", "ночей") + " · " + data.guests + " " + plural(data.guests, "гость", "гостя", "гостей") + " · " + money(data.total) + " ₽";
      form.hidden = true;
      successPanel.hidden = false;
      successPanel.focus();
    }).catch(function () {
      formStatus.textContent = "Не получилось отправить заявку. Проверьте соединение и попробуйте ещё раз.";
    }).finally(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = "Отправить заявку";
    });
  });

  newRequestBtn.addEventListener("click", function () {
    form.reset();
    clearErrors();
    setMinDates();
    successPanel.hidden = true;
    form.hidden = false;
    refresh();
    checkin.focus();
  });

  setMinDates();
  refresh();
})();
