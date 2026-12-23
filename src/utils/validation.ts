import { z } from 'zod'

// Mirrors the backend rules so users get instant feedback; the API still validates everything.
export const emailField = z.string().trim().min(1, 'Email is required').email('Enter a valid email address').max(254)
export const passwordField = z
  .string()
  .min(8, 'At least 8 characters')
  .max(128, 'At most 128 characters')
  .regex(/[A-Za-z]/, 'Must contain a letter')
  .regex(/\d/, 'Must contain a number')
export const nameField = z.string().trim().min(1, 'Required').max(80, 'Too long')
