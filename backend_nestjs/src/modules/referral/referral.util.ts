import { randomInt } from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion

/** e.g. "ADM7K4QX" — short, readable, easy to share on WhatsApp. */
export function generateReferralCode(): string {
  let code = 'ADM';
  for (let i = 0; i < 5; i++) code += ALPHABET[randomInt(0, ALPHABET.length)];
  return code;
}

export const REFERRAL_REWARD_REFERRER = 50; // points to the user who shared the code
export const REFERRAL_REWARD_NEW_USER = 25; // welcome points to the new user
export const REFERRAL_APPLY_WINDOW_DAYS = 7; // code must be applied within 7 days of signup
