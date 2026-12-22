/**
 * LENIVINS.AI · тестовое задание
 * Telegram-бот @iloyou899_bot → Google Таблица (лист «Задача 2»)
 * и подготовка листа «Задание №1».
 *
 * Как подключить — см. bot/README.md.
 * Токен бота НЕ храните в публичном репозитории: вставьте его только
 * в редакторе Apps Script (или в Script Properties).
 */

const BOT_TOKEN = 'ВСТАВЬТЕ_ТОКЕН_БОТА_СЮДА';
const SHEET_TASK1 = 'Задание №1';
const SHEET_TASK2 = 'Задача 2';
const MSK_TZ = 'Europe/Moscow';

/* ========== WEBHOOK: Telegram → Apps Script ========== */

function doGet() {
  return html_('NovaSkill bot is running');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    if (!e || !e.postData || !e.postData.contents) return html_('empty');
    const update = JSON.parse(e.postData.contents);
    const updateId = Number(update.update_id);

    const props = PropertiesService.getScriptProperties();
    const lastId = Number(props.getProperty('LAST_TELEGRAM_UPDATE_ID') || '-1');
    if (Number.isFinite(updateId) && updateId <= lastId) return html_('ok');

    const msg = update.message || update.edited_message;
    if (msg && msg.chat && typeof msg.text === 'string' && !(msg.from && msg.from.is_bot)) {
      handleMessage_(msg);
    }
    if (Number.isFinite(updateId)) props.setProperty('LAST_TELEGRAM_UPDATE_ID', String(updateId));
    return html_('ok');
  } catch (err) {
    console.error('doPost error: ' + err);
    return html_('ok');
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/**
 * Важно: HtmlService отдаёт Telegram чистый 200 без редиректа.
 * ContentService возвращает 302 — Telegram считает это ошибкой и повторяет апдейт.
 */
function html_(value) {
  return HtmlService.createHtmlOutput(value);
}

function handleMessage_(msg) {
  const chatId = msg.chat.id;
  const text = String(msg.text || '').trim();
  const from = msg.from || {};
  const sender = from.username
    ? '@' + from.username
    : [from.first_name, from.last_name].filter(Boolean).join(' ') || 'без имени';

  if (/^\/(start|help|ping)(@\w+)?\b/i.test(text)) {
    sendMessage_(chatId, 'Привет! Пришли любой email — я сохраню его в лист «Задача 2» этой Google Таблицы.');
    return;
  }

  const matches = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  const emails = [...new Set(matches.map((x) => x.trim().toLowerCase()))];

  if (!emails.length) {
    sendMessage_(chatId, 'Не нашёл email в сообщении. Пришлите адрес, например: test@example.com');
    return;
  }

  const sheet = getTask2Sheet_();
  const stamp = Utilities.formatDate(new Date(), MSK_TZ, 'dd.MM.yyyy HH:mm:ss');
  emails.forEach((email) => sheet.appendRow([stamp, sender, chatId, email]));

  sendMessage_(
    chatId,
    emails.length === 1
      ? 'Email сохранён в таблицу: ' + emails[0]
      : 'Сохранил email в таблицу: ' + emails.join(', ')
  );
}

function getTask2Sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_TASK2);
  if (!sh) sh = ss.insertSheet(SHEET_TASK2);

  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, 4).setValues([
      ['Дата и время (МСК)', 'Отправитель в Telegram', 'Chat ID', 'Email'],
    ]);
    sh.getRange(1, 1, 1, 4)
      .setFontWeight('bold')
      .setBackground('#171613')
      .setFontColor('#f4efe3')
      .setHorizontalAlignment('left')
      .setVerticalAlignment('middle')
      .setWrap(true);
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 30);
  }
  [175, 230, 120, 300].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  if (sh.getLastRow() > 0) sh.getRange(1, 1, sh.getLastRow(), 4).setVerticalAlignment('middle');
  return sh;
}

function sendMessage_(chatId, text) {
  try {
    const resp = UrlFetchApp.fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chatId, text: text }),
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() !== 200) console.error('sendMessage: ' + resp.getContentText());
  } catch (err) {
    console.error('sendMessage error: ' + err);
  }
}

/* ========== ОДИН РАЗ ПОСЛЕ РАЗВЁРТЫВАНИЯ ВЕБ-ПРИЛОЖЕНИЯ ========== */

function setWebhook() {
  const url = ScriptApp.getService().getUrl();
  if (!url) throw new Error('Сначала разверните проект как веб-приложение (Развернуть → Новое развёртывание).');
  const api = 'https://api.telegram.org/bot' + BOT_TOKEN;

  const set = UrlFetchApp.fetch(
    api + '/setWebhook?url=' + encodeURIComponent(url) + '&drop_pending_updates=true',
    { muteHttpExceptions: true }
  );
  Logger.log('setWebhook: ' + set.getContentText());

  const info = UrlFetchApp.fetch(api + '/getWebhookInfo', { muteHttpExceptions: true });
  Logger.log('getWebhookInfo: ' + info.getContentText());
}

function resetState() {
  PropertiesService.getScriptProperties().deleteProperty('LAST_TELEGRAM_UPDATE_ID');
  Logger.log('LAST_TELEGRAM_UPDATE_ID cleared');
}

function deleteWebhook() {
  const api = 'https://api.telegram.org/bot' + BOT_TOKEN;
  const res = UrlFetchApp.fetch(api + '/deleteWebhook?drop_pending_updates=true', { muteHttpExceptions: true });
  Logger.log(res.getContentText());
}

function botInfo() {
  const api = 'https://api.telegram.org/bot' + BOT_TOKEN;
  const res = UrlFetchApp.fetch(api + '/getMe', { muteHttpExceptions: true });
  Logger.log(res.getContentText());
}

/* ========== ЛИСТ «Задание №1» ========== */

function setupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh1 = ss.getSheetByName(SHEET_TASK1) || ss.insertSheet(SHEET_TASK1, 0);
  sh1.clear();
  sh1.setHiddenGridlines(true);

  const rows = [
    ['LENIVINS.AI · Тестовое задание №1', ''],
    ['Проект', 'NovaSkill — интерактивный лендинг-отчёт «Стоит ли переходить к собственному отделу продаж»'],
    ['Опубликованная страница', 'https://michaelpnz.github.io/novaskill-sales-report/'],
    ['Исходный код', 'https://github.com/MichaelPNZ/novaskill-sales-report'],
    ['Краткий вывод (2–4 предложения)', 'Переходить на собственный отдел продаж стоит: поток тёплых контактов вырос на 91% за два месяца, а у аутсорсера медиана первого ответа — 8 ч 40 мин. Оптимальный способ — собрать ядро из 10 менеджеров при графике 5/2 плюс 3 резервных (7 в смене), усилить вечернюю смену под 64% обращений и автоматизировать первое касание. Пики запусков на 2 дня (420–690 контактов и до 86 горячих заявок) закрывать резервом и подрядчиком, не раздувая постоянный штат.'],
    ['Фактическое время работы', '40 минут (включая вёрстку, проверку в Playwright, деплой и настройку бота)'],
    ['Использованные AI-инструменты', 'AI-ассистент OpenCode (генерация и проверка HTML/CSS/JS, дизайн, тесты в Playwright); Google Apps Script для Telegram-бота'],
    ['Как проверял', 'Playwright: десктоп 1440 px и мобильный 360 px, переключатели периода и воронки, слайдер штата (дефицит / баланс / резерв), модалка рекомендации'],
  ];

  sh1.getRange(1, 1, rows.length, 2).setValues(rows);
  sh1.getRange(1, 1, 1, 2).merge().setFontSize(16).setFontWeight('bold');
  sh1.getRange(1, 1, 1, 2).setBackground('#171613').setFontColor('#f4efe3').setVerticalAlignment('middle');
  sh1.setRowHeight(1, 42);
  sh1.getRange(2, 1, rows.length - 1, 1).setFontWeight('bold').setFontColor('#d94a2b').setVerticalAlignment('top');
  sh1.getRange(2, 1, rows.length - 1, 1).setWrap(true);
  sh1.getRange(2, 2, rows.length - 1, 1).setWrap(true).setVerticalAlignment('top');
  sh1.getRange(5, 2).setWrap(true);
  sh1.getRange(2, 1, rows.length - 1, 1).setBackground('#f4efe3');
  sh1.getRange(2, 2, rows.length - 1, 1).setBackground('#fbf8f0');

  // Ссылки-кликабельные
  sh1.getRange('B3:B4').setFontColor('#0e6a59');
  const linkStyle = SpreadsheetApp.newTextStyle().setForegroundColor('#0e6a59').setUnderline(true).build();
  sh1.getRange('B3').setTextStyle(linkStyle);
  sh1.getRange('B4').setTextStyle(linkStyle);

  sh1.setColumnWidth(1, 230);
  sh1.setColumnWidth(2, 760);
  sh1.setRowHeights(2, rows.length - 1, 46);
  sh1.setRowHeight(5, 120);
  sh1.setRowHeight(6, 28);
  sh1.setRowHeight(7, 46);
  sh1.setRowHeight(8, 40);

  getTask2Sheet_();

  // Убрать пустой лист по умолчанию, если он остался
  ss.getSheets().forEach((s) => {
    const name = s.getName();
    if (name !== SHEET_TASK1 && name !== SHEET_TASK2 && s.getLastRow() === 0) ss.deleteSheet(s);
  });

  // Порядок листов: 1) Задание №1, 2) Задача 2
  const first = ss.getSheetByName(SHEET_TASK1);
  const second = ss.getSheetByName(SHEET_TASK2);
  if (first && second) {
    ss.setActiveSheet(first);
    ss.moveActiveSheet(1);
    ss.setActiveSheet(second);
    ss.moveActiveSheet(2);
  }
  ss.setActiveSheet(first || ss.getSheets()[0]);
  return 'ok';
}
