import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('CodeGuardian app', () => {
  it('renders landing page', () => {
    render(<App />)
    expect(screen.getByText(/Ship secure, high-quality code/i)).toBeInTheDocument()
  })
})
