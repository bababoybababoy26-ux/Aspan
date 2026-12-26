const lang = document.querySelector("#lang");
lang.value = localStorage.language || "EN";
lang.onchange = () => {
  localStorage.language = lang.value;
  location.reload();
};
document.documentElement.lang = ["en", "ru", "kk"][lang.selectedIndex];
const words = new Map(
  `Flights|Рейсы|Рейстер
My trips|Мои поездки|Сапарларым
Admin|Управление|Басқару
Profile|Профиль|Профиль
Sign in|Войти|Кіру
Sign out|Выйти|Шығу
Welcome back|С возвращением|Қош келдіңіз
Create account|Регистрация|Тіркелу
Create an account|Создать аккаунт|Тіркелу
Register|Зарегистрироваться|Тіркелу
Already registered? Sign in|Уже есть аккаунт? Войти|Аккаунт бар ма? Кіру
Password|Пароль|Құпиясөз
Where to next?|Куда летим?|Қайда ұшамыз?
Find your next flight from Kazakhstan and beyond.|Прямые рейсы по Казахстану и за рубеж.|Қазақстан бойынша және шетелге тікелей рейстер.
One way|В одну сторону|Бір бағыт
Round trip|Туда и обратно|Барып-қайту
Economy|Эконом|Эконом
Business|Бизнес|Бизнес
Direct flights|Без пересадок|Тікелей рейстер
From|Откуда|Қайдан
To|Куда|Қайда
Departure|Вылет|Ұшу
Return|Обратно|Қайту
Passengers|Пассажиры|Жолаушылар
Passenger|Пассажир|Жолаушы
Search flights|Найти билеты|Іздеу
Popular destinations|Популярные направления|Танымал бағыттар
Lowest price|Сначала дешёвые|Ең арзан
Earliest|Ранний вылет|Ең ерте
Shortest|Меньше в пути|Ең қысқа
Select|Выбрать|Таңдау
Edit|Изменить|Өзгерту
Delete|Удалить|Жою
+ Add flight|+ Добавить рейс|+ Рейс қосу
Flight details|Данные рейса|Рейс туралы
Save flight|Сохранить рейс|Рейсті сақтау
date|Дата|Күні
time|Время|Уақыт
minutes|Минуты|Минут
price|Цена|Бағасы
← Change outbound|← Изменить первый рейс|← Алғашқы рейсті өзгерту
Gold · extra legroom +4,000 ₸|Жёлтые · больше места для ног +4 000 ₸|Сары · аяққа кең орын +4 000 ₸
Gray · taken|Серые · занято|Сұр · бос емес
Checkout|Оформление|Рәсімдеу
Use fictional names in Latin letters|Вымышленные имена латиницей|Ойдан шығарылған есімдерді латынша жазыңыз
No money will be charged|Деньги не спишутся|Ақша алынбайды
Simulate payment|Тестовая оплата|Сынақ төлемі
Demo payment successful|Тестовая оплата прошла|Сынақ төлемі сәтті өтті
All bookings|Все бронирования|Барлық броньдар
Active|Активные|Белсенді
Cancelled|Отменено|Бас тартылды
Revenue|Выручка|Түсім
Manage flights|Управление рейсами|Рейстерді басқару
PDF ticket|Билет PDF|PDF билет
Cancel|Отменить|Бас тарту
Cancel this booking?|Отменить бронь?|Броньнан бас тартасыз ба?
Delete this flight?|Удалить рейс?|Рейсті жоясыз ба?
No bookings yet.|Бронирований пока нет.|Бронь жоқ.
← Find flights|← Найти рейсы|← Рейс іздеу
Display name|Ваше имя|Атыңыз
Current password|Текущий пароль|Қазіргі құпиясөз
New password (optional)|Новый пароль (по желанию)|Жаңа құпиясөз (міндетті емес)
Save|Сохранить|Сақтау
Saved|Сохранено|Сақталды
Help|Помощь|Көмек
Student demo · Fictional flights and payments · All times UTC|Учебный проект · Рейсы и оплата вымышленные · Время UTC|Оқу жобасы · Рейстер мен төлемдер ойдан шығарылған · Уақыт UTC
Search within 90 days. Select one seat per passenger on each flight.|Ищите на ближайшие 90 дней. Выберите место для каждого пассажира на каждом рейсе.|Келесі 90 күннен іздеңіз. Әр рейсте әр жолаушыға орын таңдаңыз.
Open My trips to download or cancel each ticket separately.|В разделе «Мои поездки» можно скачать или отменить каждый билет отдельно.|Әр билетті «Сапарларым» бөлімінен бөлек жүктеп алуға немесе одан бас тартуға болады.
Choose different cities|Выберите разные города|Әртүрлі қалаларды таңдаңыз
No available flights. Try another date within the next 90 days.|Рейсов нет. Выберите другую дату в пределах 90 дней.|Рейстер жоқ. 90 күн ішінде басқа күнді таңдаңыз.
Incorrect email or password|Неверная почта или пароль|Пошта немесе құпиясөз қате
Booked flight is locked|У рейса есть брони|Рейсте бронь бар
Flight unavailable|Рейс недоступен|Рейс қолжетімсіз
Invalid return flight|Проверьте обратный рейс|Қайту рейсін тексеріңіз
Incorrect password|Неверный пароль|Құпиясөз қате
Check input values|Проверьте поля|Деректерді тексеріңіз
Duplicate entry, occupied seat or linked record|Такая запись уже есть, место занято или у рейса есть брони|Жазба бар, орын бос емес немесе рейсте бронь бар
Invalid input|Проверьте данные|Деректерді тексеріңіз
Please sign in|Войдите в аккаунт|Аккаунтқа кіріңіз
Almaty|Алматы|Алматы
Astana|Астана|Астана
Shymkent|Шымкент|Шымкент
Aktau|Актау|Ақтау
Aktobe|Актобе|Ақтөбе
Atyrau|Атырау|Атырау
Tashkent|Ташкент|Ташкент
Paris|Париж|Париж
Seoul|Сеул|Сеул
Bangkok|Бангкок|Бангкок
Istanbul|Стамбул|Ыстанбұл
New York|Нью-Йорк|Нью-Йорк
Dubai|Дубай|Дубай`
    .split("\n")
    .map((row) => {
      const cols = row.split("|");
      return [cols[0], cols[lang.selectedIndex]];
    }),
);
function tr(key) {
  return words.get(key) || key;
}
function localize(node) {
  if (node.nodeType === 3) {
    const k = node.data.trim();
    if (!k) return;
    let value = tr(k);
    if (k.includes(" · "))
      value = words.get(k) || k.split(" · ").map(tr).join(" · ");
    const ru = lang.value === "RU";
    if (/^\d+ adults?$/.test(k))
      value = k.split(" ")[0] + (ru ? " взр." : " ересек");
    if (k.endsWith(" seats left"))
      value = (ru ? "Свободно · " : "Бос орын · ") + k.split(" ")[0];
    if (k.startsWith("From ")) value = (ru ? "От " : "Бағасы ") + k.slice(5);
    if (k.endsWith("→")) value = tr(k.slice(0, -1).trim()) + " →";
    if (value !== k) node.data = node.data.replace(k, value);
  } else if (
    !["SCRIPT", "STYLE", "INPUT"].includes(node.nodeName) &&
    node.id !== "email"
  )
    node.childNodes.forEach(localize);
}
if (lang.selectedIndex > 0) {
  localize(document.body);
  new MutationObserver((ms) =>
    ms.forEach((m) => m.addedNodes.forEach(localize)),
  ).observe(document.body, { childList: true, subtree: true });
}
