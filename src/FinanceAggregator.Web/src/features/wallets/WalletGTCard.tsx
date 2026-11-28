import React, { useState, useEffect, useRef } from 'react';
import { CountUp } from 'countup.js';
import { Eye, EyeOff, AlertTriangle } from 'lucide-react';

import type { GrandTotalResponse } from '../../app/models/wallet';


interface WalletGTCardProps {
    data: GrandTotalResponse | null;
    loading: boolean;
}

export const WalletGTCard: React.FC<WalletGTCardProps> = ({ data, loading }) => {
    const [isVisible, setIsVisible] = useState<boolean>(true);
    const countUpRef = useRef<HTMLSpanElement | null>(null);
    const countUpInstance = useRef<CountUp | null>(null);
    
    useEffect(() => {
        if (data && data.isAvailable && isVisible && countUpRef.current) {
            // Initialize or update CountUp instance
            if (!countUpInstance.current) {
                countUpInstance.current = new CountUp(
                    countUpRef.current,
                    data.grandTotalUsd,
                    {
                        decimalPlaces: 2,
                        duration: 1.5,
                        separator: ','
                    }
                );
                
                if (!countUpInstance.current.error) {
                    countUpInstance.current.start();
                }
                else {
                    console.error(countUpInstance.current.error);
                }
            }
            else {
                // Smoothly animate to the new target value on balance updates
                countUpInstance.current.update(data.grandTotalUsd);
            }
        }
        
        // Cleanup instance when component unmounts or visibility toggles off
        return () => {
            countUpInstance.current = null;
        };
    }, [data, isVisible]);
    
    if (loading) {
        return (
            <div className = 'bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-center animate-pulse'>
                <div className = 'h-4 bg-slate-200 rounded w-1/3 mb-4'></div>
                <div className = 'h-8 bg-slate-200 rounded w-1/2'></div>
            </div>
        );
    }
    
    if (!data || !data.isAvailable) {
        return (
            <div className = 'bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-center'>
                <span className = 'text-xs font-semibold text-slate-400 uppercase tracking-wider'>Grand Total (USD)</span>
                <div className = 'text-2xl font-bold text-slate-400 mt-2'>Not Available</div>
            </div>
        );
    }
    
    return (
        <div className = 'bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between'>
            <div className = 'flex items-center justify-between'>
                <span className = 'text-xs font-semibold text-slate-400 uppercase tracking-wider'>Grand Total</span>
                <button
                    onClick = { () => setIsVisible(!isVisible) }
                    className = 'text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-50'
                    title = { isVisible ? 'Hide Grand Total' : 'Show Grand Total' }
                >
                    { isVisible ? <EyeOff size = {18} /> : <Eye size = {18} /> }
                </button>
            </div>
            
            <div className = 'mt-3 flex items-baseline gap-1'>
                <span className = 'text-2xl font-extrabold text-slate-800'>$</span>
                {
                    isVisible ? (
                        <span
                            ref = {countUpRef}
                            className = 'text-3xl font-extrabold text-slate-900 tracking-tight'
                        />
                    ) :
                    (
                        <span className = 'text-3xl font-extrabold text-slate-800 tracking-widest'>••••••••••••</span>
                    )
                }
            </div>
            
            {
                data.excludedTickers && data.excludedTickers.length > 0 && isVisible && (
                <div className = 'mt-4 flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50/80 px-3 py-2 rounded-xl border border-amber-200/60'>
                    <AlertTriangle size = {15} className = 'shrink-0 text-amber-500' />
                    <span>
                        Excluded assets (no rate): <strong className = 'font-semibold'>{data.excludedTickers.join(', ')}</strong>
                    </span>
                </div>)
            }
        </div>
    );
};


export default WalletGTCard;