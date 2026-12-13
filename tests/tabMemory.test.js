import test from 'node:test'
import assert from 'node:assert/strict'
import { tabForPath, noteLocation, tabTarget, currentTab, saveScroll, savedScroll, _resetTabMemory } from '../src/lib/tabMemory.js'

test('tab ownership by path', () => {
  assert.equal(tabForPath('/'), '/')
  assert.equal(tabForPath('/cook/plan'), '/cook')
  assert.equal(tabForPath('/profile'), '/friends')
  assert.equal(tabForPath('/recipe/abc'), null)
})

test('recipe opened from Pantry comes back on Pantry tab tap', () => {
  _resetTabMemory()
  noteLocation('/', '')
  noteLocation('/recipe/abc', '')
  assert.equal(currentTab(), '/')
  noteLocation('/grocery', '')
  assert.equal(currentTab(), '/grocery')
  assert.equal(tabTarget('/'), '/recipe/abc')
  // Tapping the tab you're on goes to its start page.
  assert.equal(tabTarget('/grocery'), '/grocery')
  // Never-visited tab goes to its start page.
  assert.equal(tabTarget('/friends'), '/friends')
})

test('recipe opened from Grocery belongs to Grocery, not Pantry', () => {
  _resetTabMemory()
  noteLocation('/', '')
  noteLocation('/grocery', '')
  noteLocation('/recipe/xyz', '')
  noteLocation('/friends', '?friend=f1')
  assert.equal(tabTarget('/grocery'), '/recipe/xyz')
  assert.equal(tabTarget('/'), '/')
  noteLocation('/cook', '')
  assert.equal(tabTarget('/friends'), '/friends?friend=f1')
})

test('scroll spot kept per screen', () => {
  _resetTabMemory()
  saveScroll('/', 840)
  assert.equal(savedScroll('/'), 840)
  assert.equal(savedScroll('/grocery'), undefined)
})
