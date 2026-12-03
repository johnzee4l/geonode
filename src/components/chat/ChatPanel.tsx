import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, CornerDownLeft, Eraser, Loader2, MoveUpRight, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import type { ChatReply } from '@/types/domain';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useMap } from '@/store/map';
import { useUi } from '@/store/ui';
import { askAssistant } from '@/services/api/chat';
import { isDenr } from '@/store/session';

interface Message {
  id: string;
  role: 'user' | 'agent';
  text: string;
  actions?: ChatReply['actions'];
  suggestions?: string[];
}

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function ChatPanel({ compact }: { compact?: boolean }) {
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const navigate = useNavigate();
  const dispatchAction = useMap((s) => s.dispatchAction);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearInterval(timer));
    },
    []
  );

  const stream = (reply: ChatReply) => {
    const id = uid();
    setMessages((prev) => [
      ...prev,
      { id, role: 'agent', text: '', actions: reply.actions, suggestions: reply.suggestions },
    ]);
    let index = 0;
    const timer = window.setInterval(() => {
      index += Math.max(2, Math.round(reply.text.length / 90));
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id ? { ...message, text: reply.text.slice(0, index) } : message
        )
      );
      if (index >= reply.text.length) {
        window.clearInterval(timer);
      }
    }, 14);
    timers.current.push(timer);
  };

  const send = async (text: string) => {
    const value = text.trim();
    if (!value || thinking) return;
    setMessages((prev) => [...prev, { id: uid(), role: 'user', text: value }]);
    setInput('');
    setThinking(true);
    try {
      const reply = await askAssistant(value, {
        language,
        role: user?.role ?? 'public',
      });
      setThinking(false);
      stream(reply);
    } catch {
      setThinking(false);
      toast(c('The assistant could not answer. Try again.', 'Hindi nakasagot ang katulong. Subukan muli.'), 'error');
    }
  };

  const clear = () => {
    timers.current.forEach((timer) => window.clearInterval(timer));
    setMessages([]);
    setThinking(false);
  };

  const suggestions =
    [...messages].reverse().find((m) => m.suggestions?.length)?.suggestions ??
    (language === 'en'
      ? [
          'Which crops should we plant this dry season?',
          'What mitigation tips apply this dry season?',
          'How should we plan water storage this season?',
          'Which watersheds are most at risk of water scarcity this dry season?',
          'What changed in Boac River this month?',
          'What mitigation and crop recommendations apply this dry season?',
          'Where are the best recharge zones?',
        ]
      : [
          'Anong pananim ang dapat itanim ngayong dry season?',
          'Anong mitigation tips ang dapat gawin ngayong dry season?',
          'Paano magplano ng imbakan ng tubig ngayong season?',
          'Aling mga lugar ang pinakamataas ang panganib ng kakulangan sa tubig?',
          'Ano ang nagbago sa Boac River ngayong buwan?',
          'Anong mitigation at crop recommendation ang dapat gawin ngayong dry season?',
          'Saan ang pinakamainam na recharge zones?',
        ]);

  return (
    <div className={clsx('chat', compact && 'compact')} style={{ height: '100%' }}>
      <div className="chat-scroll" ref={scrollRef}>
        {messages.length === 0 && (
          <div>
            <div className="row" style={{ gap: 8, color: 'var(--accent)' }}>
              <Sparkles size={15} />
              <span className="label" style={{ color: 'var(--accent)' }}>
                {t('chat.assistant')}
              </span>
            </div>
            <p className="small muted" style={{ marginTop: 6 }}>
              {c(
                'Ask about a sub-watershed, rainfall, priority sites, recharge zones, dry-season crops, mitigation tips or water storage. I answer from the same assessment the rest of the system uses.',
                'Magtanong tungkol sa sub-watershed, ulan, priority site, recharge zone, pananim sa dry season, mitigation tips o imbakan ng tubig. Sumasagot ako mula sa parehong pagtatasa na ginagamit ng buong sistema.'
              )}
            </p>
          </div>
        )}
        {messages.map((message) => (
          <div key={message.id} className={clsx('chat-msg', message.role)}>
            {message.role === 'agent' ? (
              <div>
                <div className="agent-body">
                  {message.text}
                  {message.text.length > 0 && thinking === false && false && <span className="caret" />}
                </div>
                {message.actions && message.actions.length > 0 && !thinking && (
                  <div className="chat-actions">
                    {message.actions.map((action, index) => (
                      <button
                        key={index}
                        type="button"
                        className="chat-chip"
                        onClick={() => {
                          dispatchAction(action);
                          if (action.kind === 'fly') {
                            toast(c('Map moved to the requested area.', 'Inilipat ang mapa sa hiniling na lugar.'));
                          } else if (action.kind === 'layer') {
                            toast(c('Layer switched.', 'Nagpalit ang layer.'));
                          } else {
                            toast(c('Highlighted on the map.', 'Na-highlight sa mapa.'));
                          }
                        }}
                      >
                        <MoveUpRight size={11} /> {action.label}
                      </button>
                    ))}
                  </div>
                )}
                {message.suggestions && message.text.length > 0 && (
                  <div className="chat-actions">
                    <button
                      type="button"
                      className="chat-chip"
                      onClick={() => {
                        void navigator.clipboard?.writeText(message.text);
                        toast(t('chat.copied'), 'success');
                      }}
                    >
                      <Copy size={11} /> {t('chat.copy')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              message.text
            )}
          </div>
        ))}
        {thinking && (
          <div className="chat-msg agent" aria-live="polite">
            <div className="row" style={{ gap: 8 }}>
              <span className="typing">
                <i />
                <i />
                <i />
              </span>
              <span className="small faint">{t('chat.thinking')}</span>
            </div>
          </div>
        )}
      </div>
      <div>
        <div className="chat-suggestions">
          {suggestions.slice(0, 3).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="chat-chip"
              onClick={() => void send(suggestion)}
              disabled={thinking}
            >
              {suggestion}
            </button>
          ))}
        </div>
        <div className="chat-input">
          <textarea
            className="textarea"
            rows={1}
            value={input}
            placeholder={t('chat.placeholder')}
            aria-label={t('chat.placeholder')}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void send(input);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-primary btn-icon"
            aria-label={t('chat.send')}
            onClick={() => void send(input)}
            disabled={!input.trim() || thinking}
          >
            {thinking ? <Loader2 size={15} className="spin" /> : <CornerDownLeft size={15} />}
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label={t('chat.clear')}
              onClick={clear}
            >
              <Eraser size={15} />
            </button>
          )}
        </div>
        <p className="small faint" style={{ marginTop: 6, fontSize: 10.5 }}>
          {t('chat.disclaimer')}{' '}
          {isDenr(user) ? (
            <button type="button" className="btn-link" style={{ fontSize: 10.5 }} onClick={() => navigate('/app/reports/new')}>
              {c('Open the report generator', 'Buksan ang report generator')}
            </button>
          ) : null}
        </p>
      </div>
    </div>
  );
}
