import { expect, test } from 'vitest'
import { convertIPv6ToBinary } from './ipaddr'

test('converts uppercase IPv6 hexadecimal digits to their numeric values', () => {
  expect(convertIPv6ToBinary('::ABCD:EF')).toBe(0xabcd00efn)
  expect(convertIPv6ToBinary('2001:DB8::1')).toBe(0x20010db8000000000000000000000001n)
})
