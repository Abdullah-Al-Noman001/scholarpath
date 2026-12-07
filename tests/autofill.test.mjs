import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTransform, resolveField, evaluateTemplate } from '../js/modules/autofill.js';

test('date transform converts ISO to DMY', () => {
  const r = applyTransform('2003-05-14', 'date_dmy', {}, 'personal.dob');
  assert.equal(r.out, '14/05/2003');
  assert.equal(r.converted, true);
});

test('german GPA conversion returns estimate', () => {
  const profile = { education: [{ grade: '3.65', scale: '4.00' }] };
  const field = { id:'g', label:'German grade', kind:'field', profileKey:'education.0.grade', transform:'gpa_german', required:false };
  const resolved = resolveField(field, profile);
  assert.equal(resolved.status, 'converted');
  assert.match(resolved.value, /^\d\.\d{2}$/);
});

test('missing field is reported missing', () => {
  const profile = { personal:{}, contact:{}, education:[], tests:[], documents:[] };
  const field = { id:'x', label:'Passport', kind:'field', profileKey:'passport.number', transform:null, required:true };
  const resolved = resolveField(field, profile);
  assert.equal(resolved.status, 'missing');
});

test('template evaluation counts statuses', () => {
  const template = { sections:[{ title:'A', fields:[
    {id:'1',label:'Given',kind:'field',profileKey:'personal.givenName',transform:null,required:true},
    {id:'2',label:'DOB',kind:'field',profileKey:'personal.dob',transform:'date_dmy',required:true},
    {id:'3',label:'Passport',kind:'field',profileKey:'passport.number',transform:null,required:true},
  ]}]};
  const profile = { personal:{givenName:'Amina', dob:'2003-05-14'}, passport:{number:''}, documents:[] };
  const ev = evaluateTemplate(template, profile);
  assert.equal(ev.counts.filled, 1);
  assert.equal(ev.counts.converted, 1);
  assert.equal(ev.counts.missing, 1);
});
