import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatComposer from '../ChatComposer'

describe('ChatComposer', () => {
  it('sends a message after trimming surrounding whitespace', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()

    render(<ChatComposer onSend={onSend} />)

    const messageInput = screen.getByRole('textbox', { name: 'Message' })

    await user.type(messageInput, '  Hello QuestAI  ')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(onSend).toHaveBeenCalledOnce()
    expect(onSend).toHaveBeenCalledWith('Hello QuestAI')
    expect(messageInput).toHaveValue('')
  })

  it('does not submit an empty or whitespace-only message', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()

    render(<ChatComposer onSend={onSend} />)

    const messageInput = screen.getByRole('textbox', { name: 'Message' })
    const sendButton = screen.getByRole('button', { name: 'Send message' })

    await user.type(messageInput, '   ')

    expect(sendButton).toBeDisabled()

    await user.keyboard('{Enter}')

    expect(onSend).not.toHaveBeenCalled()
  })

  it('does not allow submission when disabled', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()

    render(<ChatComposer onSend={onSend} disabled />)

    const messageInput = screen.getByRole('textbox', { name: 'Message' })
    const sendButton = screen.getByRole('button', { name: 'Send message' })

    expect(messageInput).toBeDisabled()
    expect(sendButton).toBeDisabled()

    await user.click(sendButton)

    expect(onSend).not.toHaveBeenCalled()
  })

  it('uses Enter to send and Shift+Enter to insert a newline', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()

    render(<ChatComposer onSend={onSend} />)

    const messageInput = screen.getByRole('textbox', { name: 'Message' })

    await user.type(messageInput, 'Hello')
    await user.keyboard('{Shift>}{Enter}{/Shift}')
    await user.type(messageInput, 'QuestAI')

    expect(messageInput).toHaveValue('Hello\nQuestAI')
    expect(onSend).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')

    expect(onSend).toHaveBeenCalledOnce()
    expect(onSend).toHaveBeenCalledWith('Hello\nQuestAI')
  })
})
