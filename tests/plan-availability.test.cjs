const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const app = readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');
const data = { window: {} };
vm.runInNewContext(readFileSync(path.join(__dirname, '../dist/content.js'), 'utf8'), data);
function helpers(context) {
  for (const name of ['isPlanAvailable', 'configurePlanButton', 'openPlanDialog']) {
    vm.runInNewContext(app.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0], context);
  }
  return context;
}
function button(plan, label) {
  const classes = new Set(['button-secondary']);
  return {
    dataset: { plan, ...(label ? { signupLabel: label } : {}) },
    label: { textContent: '' }, icons: [{ hidden: false, toggleAttribute(name, value) { assert.equal(name, 'hidden'); this.hidden = value; } }], attributes: {}, classes,
    classList: { toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); }, remove(name) { classes.delete(name); } },
    setAttribute(name, value) { this.attributes[name] = value; }
  };
}
function setup(availability = data.window.membershipContent.planAvailability) {
  let opens = 0;
  const nodes = { '#plan-dialog-title': {}, '#plan-dialog-price': {}, '#plan-dialog': { dataset: {}, showModal() { opens++; } } };
  const context = helpers({
    content: { planAvailability: { ...availability } },
    $(selector, parent) { return parent ? parent.label : nodes[selector]; },
    $$(selector, parent) { return parent.icons; }
  });
  return { context, nodes, opens: () => opens };
}

test('current availability opens Membership and closes Plus consistently with static pricing fallback', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(data.window.membershipContent.planAvailability)), { standard: true, plus: false });
  const html = readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
  for (const [plan, available] of Object.entries(data.window.membershipContent.planAvailability)) {
    const markup = html.match(new RegExp(`<button[^>]*data-plan="${plan}"[^>]*>[\\s\\S]*?</button>`))[0];
    assert.equal(/\bdisabled\b/.test(markup), !available);
    assert.equal(markup.includes('Hết Slot'), !available);
  }
});

test('all plan button placements use the same available and full states', () => {
  const { context } = setup();
  for (const placement of ['card', 'comparison', 'mobile']) {
    for (const plan of ['standard', 'plus']) {
      const fullLabel = placement === 'card' ? `Đăng ký Membership${plan === 'plus' ? ' Plus' : ''}` : undefined;
      const control = button(plan, fullLabel);
      context.configurePlanButton(control);
      const available = plan === 'standard';
      assert.equal(control.disabled, !available);
      assert.equal(control.classes.has('button-primary'), available);
      assert.equal(control.classes.has('button-secondary'), false);
      assert.equal(control.label.textContent, available ? fullLabel || 'Đăng Ký' : 'Hết Slot');
      assert.equal(control.icons[0].hidden, !available);
      assert.equal(control.attributes['aria-label'], available ? 'Đăng ký Membership' : 'Membership Plus: Hết Slot');
    }
  }
});

test('reopening Plus and closing Membership restore labels, icons and native disabled state', () => {
  const { context } = setup();
  const plus = button('plus', 'Đăng ký Membership Plus');
  context.configurePlanButton(plus);
  context.content.planAvailability.plus = true;
  context.configurePlanButton(plus);
  assert.equal(plus.disabled, false);
  assert.equal(plus.label.textContent, 'Đăng ký Membership Plus');
  assert.equal(plus.classes.has('button-primary'), true);
  assert.equal(plus.icons[0].hidden, false);
  context.content.planAvailability.standard = false;
  const standard = button('standard');
  context.configurePlanButton(standard);
  assert.equal(standard.disabled, true);
  assert.equal(standard.label.textContent, 'Hết Slot');
});

test('closed, missing and malformed availability cannot open the payment dialog', () => {
  for (const availability of [{ standard: false, plus: false }, {}, { standard: 'true', plus: 1 }]) {
    const { context, nodes, opens } = setup(availability);
    for (const plan of ['standard', 'plus', 'unknown']) context.openPlanDialog(plan);
    assert.equal(opens(), 0);
    assert.equal(nodes['#plan-dialog'].dataset.selectedPlan, undefined);
  }
});

test('available plans open their own name and price, including Plus after reopening', () => {
  const { context, nodes, opens } = setup({ standard: true, plus: true });
  for (const [plan, title, price] of [['standard', 'Membership', '3.900.000đ / 3 tháng'], ['plus', 'Membership Plus', '15.000.000đ / 3 tháng']]) {
    context.openPlanDialog(plan);
    assert.equal(nodes['#plan-dialog-title'].textContent, title);
    assert.equal(nodes['#plan-dialog-price'].textContent, price);
    assert.equal(nodes['#plan-dialog'].dataset.selectedPlan, plan);
  }
  assert.equal(opens(), 2);
});
