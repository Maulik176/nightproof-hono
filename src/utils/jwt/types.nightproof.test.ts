import { expect, it } from 'vitest'
import {
  JwtAlgorithmMismatch,
  JwtSymmetricAlgorithmNotAllowed,
  JwtAlgorithmNotAllowed,
  JwtAlgorithmNotImplemented,
  JwtAlgorithmRequired,
  JwtHeaderInvalid,
  JwtHeaderRequiresKid,
  JwtTokenInvalid,
  JwtTokenSignatureMismatched,
  JwtTokenNotBefore,
  JwtTokenExpired,
  JwtTokenIssuedAt,
  JwtTokenIssuer,
  JwtTokenAudience,
  JwtPayloadRequiresAud,
} from './types'

it('distinguishes an unsupported algorithm from a missing algorithm option by name', () => {
  const unsupported = new JwtAlgorithmNotImplemented('unsupported')
  const missing = new JwtAlgorithmRequired()

  expect(unsupported.name).toBe('JwtAlgorithmNotImplemented')
  expect(missing.name).toBe('JwtAlgorithmRequired')
})

it('identifies an algorithm mismatch separately from an algorithm outside the allowed list', () => {
  const mismatch = new JwtAlgorithmMismatch('HS256', 'HS384')

  expect(mismatch.name).toBe('JwtAlgorithmMismatch')
})

it('distinguishes symmetric algorithm restrictions from general allowed-list failures', () => {
  expect(new JwtSymmetricAlgorithmNotAllowed('HS256').name).toBe('JwtSymmetricAlgorithmNotAllowed')
  expect(new JwtAlgorithmNotAllowed('HS256', ['RS256']).name).toBe('JwtAlgorithmNotAllowed')
})

it('routes an excluded algorithm to the allowed-list handler rather than the unimplemented handler', () => {
  const handlers: Record<string, string> = {
    JwtAlgorithmNotAllowed: 'algorithm excluded',
    JwtAlgorithmNotImplemented: 'algorithm unimplemented',
  }

  expect(handlers[new JwtAlgorithmNotAllowed('HS256', ['RS256']).name]).toBe('algorithm excluded')
})

it('identifies a token used before its validity period as not yet valid', () => {
  expect(new JwtTokenNotBefore('token').name).toBe('JwtTokenNotBefore')
})

it('routes an expired token to the expiration handler rather than the not-before handler', () => {
  const handlers: Record<string, string> = {
    JwtTokenExpired: 'expired',
    JwtTokenNotBefore: 'not yet valid',
  }

  expect(handlers[new JwtTokenExpired('token').name]).toBe('expired')
})

it('identifies an invalid issued-at claim separately from a not-before failure', () => {
  expect(new JwtTokenIssuedAt(100, 101).name).toBe('JwtTokenIssuedAt')
})

it('routes issuer and audience mismatches to their respective handlers', () => {
  const handlers: Record<string, string> = {
    JwtTokenIssuer: 'issuer mismatch',
    JwtTokenAudience: 'audience mismatch',
  }

  expect(handlers[new JwtTokenIssuer('expected', 'actual').name]).toBe('issuer mismatch')
  expect(handlers[new JwtTokenAudience('expected', 'actual').name]).toBe('audience mismatch')
})

it('preserves the audience error name when rendered as a string', () => {
  const error = new JwtTokenAudience(['first', 'second'], 'other')

  expect(error.toString()).toBe('JwtTokenAudience: expected audience "first, second", got "other"')
})

it('routes a missing audience claim separately from an audience mismatch', () => {
  const handlers: Record<string, string> = {
    JwtPayloadRequiresAud: 'missing audience',
    JwtTokenAudience: 'audience mismatch',
  }

  expect(handlers[new JwtPayloadRequiresAud({}).name]).toBe('missing audience')
  expect(handlers[new JwtTokenAudience('expected', 'actual').name]).toBe('audience mismatch')
})

it('distinguishes an invalid header from an invalid token by name', () => {
  expect(new JwtHeaderInvalid({ alg: 'invalid' }).name).toBe('JwtHeaderInvalid')
  expect(new JwtTokenInvalid('token').name).toBe('JwtTokenInvalid')
})

it('routes a missing key ID separately from a generally invalid header by name', () => {
  const handlers: Record<string, string> = {
    JwtHeaderRequiresKid: 'missing key ID',
    JwtHeaderInvalid: 'invalid header',
  }
  const header = { alg: 'RS256' }

  expect(handlers[new JwtHeaderRequiresKid(header).name]).toBe('missing key ID')
  expect(handlers[new JwtHeaderInvalid(header).name]).toBe('invalid header')
})

it('routes signature mismatches separately from invalid tokens by name', () => {
  const handlers: Record<string, string> = {
    JwtTokenSignatureMismatched: 'signature mismatch',
    JwtTokenInvalid: 'invalid token',
  }

  expect(handlers[new JwtTokenSignatureMismatched('token').name]).toBe('signature mismatch')
  expect(handlers[new JwtTokenInvalid('token').name]).toBe('invalid token')
})

it('routes a missing algorithm error to the required-option handler', () => {
  const handlers: Record<string, string> = {
    JwtAlgorithmRequired: 'provide an algorithm',
    JwtAlgorithmNotImplemented: 'choose a supported algorithm',
  }

  expect(handlers[new JwtAlgorithmRequired().name]).toBe('provide an algorithm')
})
