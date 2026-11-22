const amountInput = document.getElementById('convert-from-input');
const fromCurrency = document.getElementById('convert-from-currency');
const convertButton = document.getElementById('convert-btn');
const resultInput = document.getElementById('convert-to-input');
const toCurrency = document.getElementById('convert-to-currency');
const quickRates = document.getElementById('quick-rates');
const historyContainer = document.getElementById('conversion-history');
const clearHistoryButton = document.getElementById('clear-history-btn');

const rates = {
    USD: { USD: 1, EUR: 0.89 },
    EUR: { EUR: 1, USD: 1.12 }
};

const historyKey = 'currency-converter-history';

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

function convert() {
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
    const result = amount * rates[from][to];

    resultInput.value = result.toFixed(2);

    const entry = `${amount.toFixed(2)} ${from} = ${result.toFixed(2)} ${to}`;
    const history = [entry, ...getHistory()].slice(0, 5);
    saveHistory(history);
    renderHistory(history);
}

function renderQuickRates() {
    quickRates.replaceChildren();

    [
        ['1 USD', '0.89 EUR'],
        ['1 EUR', '1.12 USD']
    ].forEach(([currency, rate]) => {
        const row = document.createElement('p');
        row.textContent = `${currency} = ${rate}`;
        quickRates.appendChild(row);
    });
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
amountInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') convert();
});
clearHistoryButton.addEventListener('click', () => {
    saveHistory([]);
    renderHistory([]);
});

renderQuickRates();
renderHistory();
