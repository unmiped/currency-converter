const amountInput = document.getElementById('convert-from-input');
const fromCurrency = document.getElementById('convert-from-currency');
const convertButton = document.getElementById('convert-btn');
const resultInput = document.getElementById('convert-to-input');
const toCurrency = document.getElementById('convert-to-currency');
const swapButton = document.getElementById('swap-btn');
const fromIcon = document.getElementById('convert-from-icon');
const toIcon = document.getElementById('convert-to-icon');
const quickRates = document.getElementById('quick-rates');
const historyContainer = document.getElementById('conversion-history');
const clearHistoryButton = document.getElementById('clear-history-btn');

const API_URL = 'https://api.frankfurter.dev/v1/latest';
const quickCurrencies = ['EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY'];
const rateCache = new Map();
const historyKey = 'currency-converter-history';
const currencyFlags = {
    USD: 'us',
    EUR: 'eu',
    GBP: 'gb',
    JPY: 'jp',
    CAD: 'ca',
    AUD: 'au',
    CHF: 'ch',
    CNY: 'cn'
};

function updateCurrencyIcon(icon, currency) {
    icon.className = `fi fi-${currencyFlags[currency]}`;
}

function getHistory() {
    try {
        return JSON.parse(localStorage.getItem(historyKey)) || [];
    } catch {
        return [];
    }
}

function saveHistory(history) {
    localStorage.setItem(historyKey, JSON.stringify(history));
}

async function getRates(base, symbols) {
    const cacheKey = `${base}:${symbols}`;
    if (rateCache.has(cacheKey)) return rateCache.get(cacheKey);

    const response = await fetch(`${API_URL}?base=${base}&symbols=${symbols}`);
    if (!response.ok) throw new Error('Unable to load exchange rates');

    const data = await response.json();
    rateCache.set(cacheKey, data);
    return data;
}

async function convert() {
    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount < 0) {
        resultInput.value = '';
        amountInput.setCustomValidity('Enter a valid amount of zero or more.');
        amountInput.reportValidity();
        return;
    }

    amountInput.setCustomValidity('');

    const from = fromCurrency.value;
    const to = toCurrency.value;
    convertButton.disabled = true;
    convertButton.textContent = 'Loading...';

    try {
        let result = amount;

        if (from !== to) {
            const data = await getRates(from, to);
            if (!data.rates[to]) throw new Error(`No rate available for ${from} to ${to}`);
            result = amount * data.rates[to];
        }

        resultInput.value = result.toFixed(2);

        const entry = `${amount.toFixed(2)} ${from} = ${result.toFixed(2)} ${to}`;
        const history = [entry, ...getHistory()].slice(0, 5);
        saveHistory(history);
        renderHistory(history);
    } catch (error) {
        resultInput.value = '';
        quickRates.textContent = error.message;
    } finally {
        convertButton.disabled = false;
        convertButton.textContent = 'Convert';
    }
}

async function renderQuickRates() {
    quickRates.replaceChildren();
    const loading = document.createElement('p');
    loading.textContent = 'Loading live rates...';
    quickRates.appendChild(loading);

    try {
        const data = await getRates('USD', quickCurrencies.join(','));
        quickRates.replaceChildren();

        quickCurrencies.forEach((currency) => {
            if (!data.rates[currency]) return;
            const row = document.createElement('p');
            const icon = document.createElement('span');
            icon.className = `fi fi-${currencyFlags[currency]} quick-rate-icon`;
            icon.setAttribute('aria-hidden', 'true');
            row.append(icon, `1 USD = ${data.rates[currency].toFixed(4)} ${currency}`);
            quickRates.appendChild(row);
        });
    } catch (error) {
        quickRates.textContent = error.message;
    }
}

function renderHistory(history = getHistory()) {
    historyContainer.replaceChildren();

    if (history.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No conversions yet';
        historyContainer.appendChild(empty);
        return;
    }

    history.forEach((entry) => {
        const row = document.createElement('p');
        row.textContent = entry;
        historyContainer.appendChild(row);
    });
}

convertButton.addEventListener('click', convert);
fromCurrency.addEventListener('change', () => updateCurrencyIcon(fromIcon, fromCurrency.value));
toCurrency.addEventListener('change', () => updateCurrencyIcon(toIcon, toCurrency.value));
swapButton.addEventListener('click', () => {
    const previousFrom = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousFrom;
    updateCurrencyIcon(fromIcon, fromCurrency.value);
    updateCurrencyIcon(toIcon, toCurrency.value);
    resultInput.value = '';

    if (amountInput.value) convert();
});
amountInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') convert();
});
clearHistoryButton.addEventListener('click', () => {
    saveHistory([]);
    renderHistory([]);
});

renderQuickRates();
renderHistory();
