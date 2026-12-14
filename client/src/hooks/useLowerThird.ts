import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { LowerThirdState } from '../types';

/**
 * Socket dedicado ao overlay `/lowerthird`.
 * Sem token/senha: o servidor libera o dock pelo referer da página.
 */
export function useLowerThird() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [state, setState] = useState<LowerThirdState | null>(null);

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setError('');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (err) => {
      setError(err.message);
      setConnected(false);
    });

    socket.on('lowerThird', (newState: LowerThirdState) => {
      setState(newState);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Primeira pintura imediata: o endpoint é público justamente para o overlay.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/lower-thirds/state')
      .then((res) => res.json())
      .then((res: { status?: string; presets?: LowerThirdState['presets']; activePresetId?: string | null }) => {
        if (cancelled || res?.status !== 'ok') return;
        setState((prev) =>
          prev ?? { presets: res.presets ?? [], activePresetId: res.activePresetId ?? null }
        );
      })
      .catch(() => {
        // O socket continua sendo a fonte principal; falha silenciosa aqui é aceitável.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { connected, error, state };
}
