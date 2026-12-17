(function (global) {
  'use strict';
  const sizes = { budget: 7, reserve: 4, housing: 8, car: 6, jobs: 10 };
  const safe = n => Number.isSafeInteger(n);
  function integer(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return 0;
    if (!/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    return safe(n) ? n : null;
  }
  function cents(value) {
    let raw = String(value ?? '').trim();
    if (!raw) return 0;
    if (raw.startsWith('€')) raw = raw.slice(1).trim();
    else if (raw.endsWith('€')) raw = raw.slice(0, -1).trim();
    if (!raw) return null;
    if (/\s/.test(raw)) {
      if (!/^[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?$/.test(raw)) return null;
      raw = raw.replace(/[ \u00a0\u202f]/g, '');
    }
    if (/^[.,]\d{1,2}$/.test(raw)) raw = '0' + raw;
    if (!/^\d+(?:[.,]\d+)*$/.test(raw)) return null;
    let whole = raw, fraction = '';
    if (raw.includes('.') && raw.includes(',')) {
      const separator = raw.lastIndexOf('.') > raw.lastIndexOf(',') ? '.' : ',';
      const grouping = separator === '.' ? ',' : '.';
      const index = raw.lastIndexOf(separator);
      whole = raw.slice(0, index); fraction = raw.slice(index + 1);
      if (!/^\d{1,2}$/.test(fraction)) return null;
      const pattern = new RegExp('^[1-9]\\d{0,2}(?:\\' + grouping + '\\d{3})+$');
      if (!pattern.test(whole)) return null;
      whole = whole.split(grouping).join('');
    } else if (raw.includes('.') || raw.includes(',')) {
      const separator = raw.includes('.') ? '.' : ',';
      const parts = raw.split(separator);
      if (parts.length === 2 && /^\d{1,2}$/.test(parts[1])) {
        whole = parts[0]; fraction = parts[1];
      } else {
        const pattern = new RegExp('^[1-9]\\d{0,2}(?:\\' + separator + '\\d{3})+$');
        if (!pattern.test(raw)) return null;
        whole = parts.join('');
      }
    }
    const n = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return safe(n) && n >= 0 ? n : null;
  }
  function number(value, options = {}) {
    const n = options.integer ? integer(value) : cents(value);
    return n === null ? null : options.integer ? n : n / 100;
  }
  const sum = values => values.reduce((a, b) => a + b, 0);
  function calculate(type, values) {
    if (!sizes[type] || !Array.isArray(values)) return null;
    const v = Array.from({ length: sizes[type] }, (_, i) => type === 'reserve' && i === 2 ? integer(values[i]) : cents(values[i]));
    if (v.some(n => n === null)) return null;
    let main, secondary, labels, extra = {};
    if (type === 'budget') {
      main = sum(v.slice(1)); secondary = v[0] - main;
      labels = ['Total de despesas', 'Saldo ou défice'];
    } else if (type === 'reserve') {
      main = v[0] + v[1] * v[2]; secondary = v[3] - main;
      labels = ['Reserva necessária', 'Excedente ou valor em falta'];
    } else if (type === 'housing') {
      main = sum(v.slice(0, 4)); secondary = sum(v.slice(4, 8));
      extra = { annualA: main * 12, annualB: secondary * 12, difference: Math.abs(main - secondary), annualDifference: Math.abs(main - secondary) * 12 };
      labels = ['Opção A — total mensal', 'Opção B — total mensal'];
    } else if (type === 'car') {
      main = sum(v); secondary = main * 12; labels = ['Total mensal', 'Total anual'];
    } else {
      main = v[0] - sum(v.slice(1, 5)); secondary = v[5] - sum(v.slice(6, 10));
      extra = { difference: Math.abs(main - secondary) };
      labels = ['Disponível na proposta A', 'Disponível na proposta B'];
    }
    if (![main, secondary, ...Object.values(extra)].every(safe)) return null;
    const result = { main: main / 100, secondary: secondary / 100, labels };
    for (const [key, value] of Object.entries(extra)) result[key] = value / 100;
    return result;
  }
  function init() {
    global.document.querySelectorAll('[data-calculator]').forEach(form => {
      if (form.dataset.calculatorInitialized === 'true') return;
      const result = form.querySelector('[data-result]');
      if (!result) return;
      form.dataset.calculatorInitialized = 'true';
      const inputs = Array.from(form.querySelectorAll('input[data-value]'));
      const money = n => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'EUR' }).format(n);
      const el = (tag, text, className) => {
        const node = global.document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
      };
      function card(title, entries) {
        const node = el('section', undefined, 'calculator-result-card');
        node.append(el('h3', title));
        const list = el('dl');
        entries.forEach(([label, amount]) => { list.append(el('dt', label), el('dd', money(amount))); });
        node.append(list); return node;
      }
      function show(value) {
        result.replaceChildren(); result.dataset.state = 'calculated';
        result.append(el('h2', 'Resultado da simulação'));
        const grid = el('div', undefined, 'calculator-result-grid');
        const type = form.dataset.calculator;
        if (type === 'housing') {
          grid.append(card('Opção A', [['Total mensal', value.main], ['Total anual', value.annualA]]), card('Opção B', [['Total mensal', value.secondary], ['Total anual', value.annualB]]));
          result.append(grid);
          const text = value.main === value.secondary ? 'As duas opções têm o mesmo custo mensal e anual.' :
            'A opção ' + (value.main < value.secondary ? 'A' : 'B') + ' custa ' + money(value.difference) + ' menos por mês, uma diferença de ' + money(value.annualDifference) + ' por ano.';
          result.append(el('p', text, 'calculator-result-summary'));
        } else if (type === 'jobs') {
          grid.append(card('Proposta A', [[value.main < 0 ? 'Valor em falta após os custos' : 'Disponível após os custos', Math.abs(value.main)]]), card('Proposta B', [[value.secondary < 0 ? 'Valor em falta após os custos' : 'Disponível após os custos', Math.abs(value.secondary)]]));
          result.append(grid);
          const text = value.main === value.secondary ? 'As duas propostas têm o mesmo saldo mensal após os custos informados.' :
            'A proposta ' + (value.main > value.secondary ? 'A' : 'B') + ' deixa um saldo mensal ' + money(value.difference) + ' maior após os custos informados.';
          result.append(el('p', text, 'calculator-result-summary'));
        } else if (type === 'budget') {
          grid.append(card('Despesas', [['Total mensal', value.main]]), card(value.secondary < 0 ? 'Défice mensal' : 'Saldo mensal', [[value.secondary < 0 ? 'Valor em falta' : 'Valor disponível', Math.abs(value.secondary)]]));
          result.append(grid, el('p', value.secondary < 0 ? 'As despesas informadas ultrapassam o rendimento mensal.' : value.secondary === 0 ? 'O rendimento e as despesas informados estão equilibrados.' : 'O rendimento informado cobre as despesas e deixa o saldo indicado.', 'calculator-result-summary'));
        } else if (type === 'reserve') {
          grid.append(card('Reserva necessária', [['Custos iniciais e meses de reserva', value.main]]), card(value.secondary < 0 ? 'Falta poupar' : value.secondary === 0 ? 'Reserva coberta' : 'Excedente', [[value.secondary < 0 ? 'Valor em falta' : 'Valor além da reserva necessária', Math.abs(value.secondary)]]));
          result.append(grid, el('p', value.secondary < 0 ? 'A poupança informada ainda não cobre a reserva calculada.' : 'A poupança informada cobre a reserva calculada.', 'calculator-result-summary'));
        } else {
          grid.append(card('Custo mensal', [['Total informado', value.main]]), card('Custo anual', [['Estimativa para 12 meses', value.secondary]]));result.append(grid);
        }
      }
      function validate(input) {
        const isInteger = input.dataset.integer === 'true';
        const valid = number(input.value, { integer: isInteger }) !== null;
        const error = global.document.getElementById(input.id + '-error');
        if (valid) { input.removeAttribute('aria-invalid'); if (error) error.textContent = ''; }
        else { input.setAttribute('aria-invalid', 'true'); if (error) error.textContent = isInteger ? 'Informe zero ou um número inteiro de meses, sem separadores.' : 'Informe um valor positivo ou zero. Exemplos: 1234,56 ou 1.234,56.'; }
        return valid;
      }
      form.addEventListener('submit', event => {
        event.preventDefault();
        const invalid = inputs.filter(input => !validate(input));
        if (invalid.length) {
          result.textContent = 'Revise os campos indicados.'; result.dataset.state = 'error'; invalid[0].focus(); return;
        }
        const value = calculate(form.dataset.calculator, inputs.map(input => input.value));
        if (!value) { result.textContent = 'Não foi possível calcular com esses valores. Confira os montantes e a quantidade de meses.'; result.dataset.state = 'error'; return; }
        show(value);
      });
      form.addEventListener('input', event => {
        if (!inputs.includes(event.target)) return;
        if (event.target.hasAttribute('aria-invalid') && number(event.target.value, { integer: event.target.dataset.integer === 'true' }) !== null) validate(event.target);
        if (result.dataset.state === 'calculated') { result.textContent = 'Valores alterados. Clique em Calcular para atualizar o resultado.'; result.dataset.state = 'stale'; }
      });
      form.addEventListener('reset', () => {
        result.replaceChildren(); delete result.dataset.state;
        inputs.forEach(input => { input.removeAttribute('aria-invalid'); const error = global.document.getElementById(input.id + '-error'); if (error) error.textContent = ''; });
      });
    });
  }
  if (typeof module !== 'undefined') module.exports = { number, calculate };
  if (global.document) {
    if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
