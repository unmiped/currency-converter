const amountInput = document.getElementById('convert-from-input');
const fromCurrency = document.getElementById('convert-from-currency');
const convertButton = document.getElementById('convert-btn');
const resultInput = document.getElementById('convert-to-input');
const toCurrency = document.getElementById('convert-to-currency');
const swapButton = document.getElementById('swap-btn');
const fromIcon = document.getElementById('convert-from-icon');
const toIcon = document.getElementById('convert-to-icon');
const fromCode = document.getElementById('convert-from-code');
const toCode = document.getElementById('convert-to-code');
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

const currencyNames = {
    USD: 'US Dollar',
    EUR: 'Euro',
    GBP: 'British Pound',
    JPY: 'Japanese Yen',
    CAD: 'Canadian Dollar',
    AUD: 'Australian Dollar',
    CHF: 'Swiss Franc',
    CNY: 'Chinese Yuan'
};

function updateCurrencySelect(select, icon, code) {
    const currency = select.value;
    icon.className = `fi fi-${currencyFlags[currency]}`;
    code.textContent = currency;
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
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'quick-rate-row';
            const icon = document.createElement('span');
            icon.className = `fi fi-${currencyFlags[currency]} quick-rate-icon`;
            icon.setAttribute('aria-hidden', 'true');
            const name = document.createElement('span');
            name.className = 'quick-rate-name';
            name.textContent = currencyNames[currency];
            const value = document.createElement('strong');
            value.textContent = data.rates[currency].toFixed(4);
            row.append(icon, name, value);
            row.addEventListener('click', () => {
                toCurrency.value = currency;
                updateCurrencySelect(toCurrency, toIcon, toCode);
                if (amountInput.value) convert();
            });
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

function setupCurrencySelect(select, trigger, menu, icon, code) {
    [...select.options].forEach((option) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'currency-option';
        item.setAttribute('role', 'option');
        item.dataset.value = option.value;
        item.innerHTML = `<span class="fi fi-${currencyFlags[option.value]}" aria-hidden="true"></span><span><strong>${option.value}</strong><small>${currencyNames[option.value]}</small></span>`;

        item.addEventListener('click', () => {
            select.value = option.value;
            updateCurrencySelect(select, icon, code);
            menu.classList.remove('open');
            trigger.setAttribute('aria-expanded', 'false');
        });
        menu.appendChild(item);
    });

    trigger.addEventListener('click', () => {
        document.querySelectorAll('.currency-menu.open').forEach((openMenu) => {
            if (openMenu !== menu) openMenu.classList.remove('open');
        });
        menu.classList.toggle('open');
        trigger.setAttribute('aria-expanded', String(menu.classList.contains('open')));
    });

    select.addEventListener('change', () => updateCurrencySelect(select, icon, code));
}

setupCurrencySelect(
    fromCurrency,
    document.getElementById('convert-from-trigger'),
    document.getElementById('convert-from-menu'),
    fromIcon,
    fromCode
);
setupCurrencySelect(
    toCurrency,
    document.getElementById('convert-to-trigger'),
    document.getElementById('convert-to-menu'),
    toIcon,
    toCode
);
updateCurrencySelect(fromCurrency, fromIcon, fromCode);
updateCurrencySelect(toCurrency, toIcon, toCode);

document.addEventListener('click', (event) => {
    if (event.target.closest('.currency-select')) return;
    document.querySelectorAll('.currency-menu.open').forEach((menu) => {
        menu.classList.remove('open');
        menu.parentElement.querySelector('.currency-trigger').setAttribute('aria-expanded', 'false');
    });
});

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('.currency-menu.open').forEach((menu) => {
        menu.classList.remove('open');
        menu.parentElement.querySelector('.currency-trigger').setAttribute('aria-expanded', 'false');
    });
});

swapButton.addEventListener('click', () => {
    const previousFrom = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousFrom;
    updateCurrencySelect(fromCurrency, fromIcon, fromCode);
    updateCurrencySelect(toCurrency, toIcon, toCode);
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
