import { describe, expect, it } from 'vitest'
import { detectPlatform, installOfferDue } from './install'

const IOS_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
const IOS_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0.0.0 Mobile/15E148 Safari/604.1'
const IOS_INSTAGRAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E236 Instagram 330.0.0.0.0 (iPhone14,5)'
const IOS_FACEBOOK = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21E236 [FBAN/FBIOS;FBAV/450.0]'
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36'
const ANDROID_INSTAGRAM = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36 Instagram 330.0.0.0'

describe('detectPlatform', () => {
  it('knows iPhone Safari', () => expect(detectPlatform({ ua: IOS_SAFARI })).toBe('ios-safari'))
  it('knows iPhone Chrome', () => expect(detectPlatform({ ua: IOS_CHROME })).toBe('ios-browser'))
  it('knows the Instagram and Facebook in-app browsers', () => {
    expect(detectPlatform({ ua: IOS_INSTAGRAM })).toBe('ios-inapp')
    expect(detectPlatform({ ua: IOS_FACEBOOK })).toBe('ios-inapp')
    expect(detectPlatform({ ua: ANDROID_INSTAGRAM })).toBe('android-inapp')
  })
  it('knows Android Chrome', () => expect(detectPlatform({ ua: ANDROID_CHROME })).toBe('android'))
  it('knows an iPad that reports as a Mac', () => {
    expect(detectPlatform({ ua: IOS_SAFARI.replace('iPhone', 'Macintosh'), maxTouchPoints: 5 })).toBe('ios-safari')
  })
  it('never offers once installed', () => {
    expect(detectPlatform({ ua: IOS_SAFARI, standalone: true })).toBe('standalone')
    expect(detectPlatform({ ua: ANDROID_CHROME, standalone: true })).toBe('standalone')
  })
  it('leaves desktop alone', () => expect(detectPlatform({ ua: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/124' })).toBe('other'))
})

describe('installOfferDue', () => {
  const day = 24 * 60 * 60 * 1000
  it('asks when never asked', () => expect(installOfferDue(null, 0)).toBe(true))
  it('waits 3 days after the first skip', () => {
    expect(installOfferDue({ skips: 1, last: 0 }, 2 * day)).toBe(false)
    expect(installOfferDue({ skips: 1, last: 0 }, 3 * day)).toBe(true)
  })
  it('never asks a third time', () => expect(installOfferDue({ skips: 2, last: 0 }, 30 * day)).toBe(false))
})
