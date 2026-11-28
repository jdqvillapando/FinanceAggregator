import { useEffect, useRef } from 'react';
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';

import { useAppDispatch, useAppSelector } from '../../app/store/configureStore';
import { fetchWalletGrandTotal, selectAllWallets, selectSelectedWalletId, updateAssetBalance } from '../../features/wallets/reducers/walletSlice';
import { GATEWAY_URL } from '../utils/constants';


export const useWalletHub = () => {
    const dispatch = useAppDispatch();
    // Guard using active user session metadata (token is concealed in HttpOnly cookie)
    const user = useAppSelector(state => state.auth.user);
    const wallets = useAppSelector(selectAllWallets);
    const selectedWalletId = useAppSelector(selectSelectedWalletId);

    const connectionRef = useRef<HubConnection | null>(null);
    // Keep latest wallet state in a ref so the SignalR callback reads fresh values without forcing the WebSocket connection to restart on state changes
    const walletContextRef = useRef({ wallets, selectedWalletId });

    useEffect(() => {
        walletContextRef.current = { wallets, selectedWalletId };
    }, [wallets, selectedWalletId]);

    useEffect(() => {
        // Guard condition: Only establish a persistent connection if the user is actively authenticated
        if (!user) {
            if (connectionRef.current) {
                connectionRef.current.stop();
                connectionRef.current = null;
            }

            return;
        }

        // Initialize the HubConnectionBuilder targeting our YARP proxy gateway path routing
        const connection = new HubConnectionBuilder()
            .withUrl(`${GATEWAY_URL}/hubs/wallets`, {
                withCredentials: true // Transmits HttpOnly 'jwt' cookie during handshake
            })
            .configureLogging(LogLevel.Warning)
            .withAutomaticReconnect() // Auto-handle unexpected Wi-Fi drops or socket teardowns
            .build();

        connection.onreconnecting((error) => console.warn('[WebSocket Status] Reconnecting due to: ', error));
        connection.onreconnected(() => console.log('[WebSocket Status] Connection restored.'));
        connection.onclose((error) => { if (error) console.error('[WebSocket Status] Connection closed with error: ', error); });

        // Register the strongly-typed streaming channel method mapped to our C# contract
        connection.on('BalanceUpdated', (assetId: string, newBalance: number) => {
            console.log(`[WebSocket Stream] Asset ${assetId} balance reconciled live: $${newBalance}`);
            
            // Dispatch the values straight to Redux for instantaneous, zero-refresh UI hydration!
            dispatch(updateAssetBalance({ assetId, newBalance }));

            // Recalculate Grand Total if the updated asset belongs to the currently selected wallet
            const { wallets: currentWallets, selectedWalletId: activeWalletId } = walletContextRef.current;
            if (activeWalletId) {
                const activeWallet = currentWallets.find((w) => w.id === activeWalletId);
                const belongsToActiveWallet = activeWallet?.assets.some((a) => a.id === assetId);

                if (belongsToActiveWallet) {
                    dispatch(fetchWalletGrandTotal(activeWalletId));
                }
            }
        });

        // Fire the asynchronous connection pipeline
        connection.start()
            .then(() => console.log('[WebSocket Status] Securely connected to YARP WalletHub stream backplane.'))
            .catch((error) => console.error('[WebSocket Status] Hub Connection Error: ', error));

        connectionRef.current = connection;

        // Clean up and tear down the socket gracefully when the component unmounts or user logs out
        return () => {
            if (connectionRef.current) {
                connectionRef.current.stop();
                connectionRef.current = null;
            }
        };
    }, [user, dispatch]);
};