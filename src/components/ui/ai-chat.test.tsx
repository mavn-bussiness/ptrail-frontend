import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AiChat } from './ai-chat';

describe('AiChat', () => {
  it('passes the latest question along with the full conversation history', async () => {
    const onAsk = vi.fn().mockResolvedValue({ answer: 'ok', sources: [] });

    render(<AiChat onAsk={onAsk} placeholder="Ask something" />);

    fireEvent.change(screen.getByPlaceholderText(/ask a question/i), {
      target: { value: 'Summarise this document' },
    });
    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(onAsk).toHaveBeenCalledTimes(1));

    expect(onAsk).toHaveBeenCalledWith('Summarise this document', [
      { role: 'user', content: 'Summarise this document' },
    ]);
  });
});
