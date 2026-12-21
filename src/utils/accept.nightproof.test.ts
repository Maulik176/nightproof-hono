import { expect, test } from 'vitest'
import { parseAccept } from './accept'

test('skips quoted commas in an entry with a missing media type', () => {
  const header = ';foo="bad,phantom/type",application/json;q=0.4'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { q: '0.4' }, q: 0.4 },
  ])
})

test('ignores a comma after an escaped quote in an invalid entry', () => {
  const header = ';foo="bad\\"quoted,phantom/type",application/json;q=0.4'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { q: '0.4' }, q: 0.4 },
  ])
})

test('trims whitespace before parameter equals signs and sorts by quality', () => {
  const header = 'text/html;charset \t=utf-8;q =0.5,application/json;q=0.9'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { q: '0.9' }, q: 0.9 },
    { type: 'text/html', params: { charset: 'utf-8', q: '0.5' }, q: 0.5 },
  ])
})

test('continues past an empty parameter to parse the quality and next entry', () => {
  const header = 'text/html;;q=0.5,application/json;q=0.8'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { q: '0.8' }, q: 0.8 },
    { type: 'text/html', params: { q: '0.5' }, q: 0.5 },
  ])
})

test('preserves delimiters immediately after an invalid equals value', () => {
  const header = 'text/html;bad==;charset=utf-8,application/json;bad==,image/png'
  expect(parseAccept(header)).toEqual([
    { type: 'text/html', params: { charset: 'utf-8' }, q: 1 },
    { type: 'application/json', params: {}, q: 1 },
    { type: 'image/png', params: {}, q: 1 },
  ])
})

test('prefers lowercase quality when both parameter spellings are present', () => {
  const header = 'text/html;q=0.2;Q=0.9,application/json;q=0.5'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { q: '0.5' }, q: 0.5 },
    { type: 'text/html', params: { q: '0.2', Q: '0.9' }, q: 0.2 },
  ])
})

test('preserves case when unescaping a quoted parameter value', () => {
  const header = 'text/html;charset="UTF\\-8";q=0.5'
  expect(parseAccept(header)).toEqual([
    { type: 'text/html', params: { charset: 'UTF-8', q: '0.5' }, q: 0.5 },
  ])
})

test('trims whitespace from unquoted values before parameter and entry delimiters', () => {
  const header = 'text/html;charset=utf-8 \t;q=0.5,application/json;charset=ascii  ,image/png'
  expect(parseAccept(header)).toEqual([
    { type: 'application/json', params: { charset: 'ascii' }, q: 1 },
    { type: 'image/png', params: {}, q: 1 },
    { type: 'text/html', params: { charset: 'utf-8', q: '0.5' }, q: 0.5 },
  ])
})

test('trims trailing whitespace from a final unquoted parameter', () => {
  const header = 'text/html;charset=utf-8 \t'
  expect(parseAccept(header)).toEqual([
    { type: 'text/html', params: { charset: 'utf-8' }, q: 1 },
  ])
})

test('continues parsing parameters after an invalid parameter value', () => {
  const header = 'text/html;bad==oops;charset=utf-8;q=0.5,application/json;q=0.4'
  expect(parseAccept(header)).toEqual([
    { type: 'text/html', params: { charset: 'utf-8', q: '0.5' }, q: 0.5 },
    { type: 'application/json', params: { q: '0.4' }, q: 0.4 },
  ])
})

test('defaults lowercase and mixed-case nan qualities while preserving preference', () => {
  const header = 'application/json;q=0.8,text/html;q=nan,image/png;q=Nan,application/xml;q=NaN'
  expect(parseAccept(header)).toEqual([
    { type: 'text/html', params: { q: 'nan' }, q: 1 },
    { type: 'image/png', params: { q: 'Nan' }, q: 1 },
    { type: 'application/json', params: { q: '0.8' }, q: 0.8 },
    { type: 'application/xml', params: { q: 'NaN' }, q: 0 },
  ])
})
