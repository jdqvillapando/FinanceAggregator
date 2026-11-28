import { useEffect, useState } from 'react';
import { Plus, Trash2, Wallet as WalletIcon } from 'lucide-react';

import { useAppSelector, useAppDispatch } from '../../app/store/configureStore';
import {
    setWallets,
    setLoading,
    selectAllWallets,
    selectWalletsLoading,
    setSelectedWalletId,
    fetchWalletGrandTotal,
    selectSelectedWalletId,
    selectGrandTotal,
    selectGrandTotalLoading 
} from './reducers/walletSlice';

import agent from '../../app/api/agent';
import { Button, Dropdown, type DropdownOption } from '../../common/components';
import { formatAssetDisplay } from '../../common/utils/localization';

import { TransactionType } from '../../app/models/transaction';

import TransactionModal from '../transactions/TransactionModal';
import TransactionHistoryList from '../transactions/TransactionHistoryList';

import AddAssetModal from './AddAssetModal';
import RemoveAssetModal from './RemoveAssetModal';
import WalletGTCard from './WalletGTCard';


const Dashboard = () => {
    const dispatch = useAppDispatch();
    // Optimized memoized selectors
    const wallets = useAppSelector(selectAllWallets);
    const loading = useAppSelector(selectWalletsLoading);
    const selectedWalletId = useAppSelector(selectSelectedWalletId);
    const grandTotalData = useAppSelector(selectGrandTotal);
    const grandTotalLoading = useAppSelector(selectGrandTotalLoading);

    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState<{ walletId: string, assetId: string, ticker: string } | null>(null);
    const [transactionModalType, setTransactionModalType] = useState<TransactionType>(TransactionType.Deposit);
    const [focusedAsset, setFocusedAsset] = useState<{ walletId: string, assetId: string, ticker: string, locale: string | null } | null>(null); // Dual-Panel focus selection state
    const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
    const [isRemoveAssetModalOpen, setIsRemoveAssetModalOpen] = useState(false);
    const [addAssetWalletId, setAddAssetWalletId] = useState<string>('');
    const [removeAsset, setRemoveAsset] = useState<{ walletId: string; ticker: string } | null>(null);

    const activeWallet = wallets.find((w) => w.id === selectedWalletId) ?? wallets[0] ?? null;

    const walletOptions: DropdownOption[] = wallets.map((w) => ({
        value: w.id,
        label: `${w.name} (${w.id.substring(0, 8)}...)`,
    }));

    const selectedWalletOption = activeWallet ? walletOptions.find((opt) => opt.value === activeWallet.id) ?? null : null;

    const handleWalletSwitch = (newWalletId: string) => {
        dispatch(setSelectedWalletId(newWalletId));
        setFocusedAsset(null); // Clear focused asset ledger when switching wallets
    };

    const openModal = (walletId: string, assetId: string, ticker: string, type: TransactionType) => {
        setSelectedAsset({ walletId, assetId, ticker });
        setTransactionModalType(type);
        setIsTransactionModalOpen(true);
    };

    useEffect(() => {
        dispatch(setLoading(true));
        agent.walletService
            .getWallets()
            .then(response => {
                if (response.isSuccess) dispatch(setWallets(response.data));
            })
            .catch((error) => console.error('Failed to fetch Wallets data:', error))
            .finally(() => dispatch(setLoading(false)));
    }, [dispatch]);

    // Fetch Grand Total whenever the selected/active wallet changes
    useEffect(() => {
        if (activeWallet?.id) {
            dispatch(fetchWalletGrandTotal(activeWallet.id));
        }
    }, [activeWallet?.id, dispatch]);

    if (loading) return (
        <div className = 'flex justify-center items-center h-64'>
            <div className = 'animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600'></div>
        </div>
    );

    return (
        <div className = 'space-y-6'>
            {/* MASTER SYSTEM LAYOUT MATRIX DESEGREGATION GRID */}
            <div className = 'grid grid-cols-1 lg:grid-cols-3 gap-6 items-start'>
                {/* LEFT PORTION: MAIN ASSET LEDGER CARDS (Takes up 2/3 of space) */}
                <div className = 'lg:col-span-2 space-y-6'>
                    {/* WALLET SWITCHER BAR (Shown when multiple wallets exist) */}
                    {
                        wallets && wallets.length > 1 && activeWallet && (
                            <div className = 'bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                                <div className = 'flex items-center gap-2 text-slate-700'>
                                    <WalletIcon size = {18} className = 'text-indigo-600' />
                                    <span className = 'text-xs font-bold uppercase tracking-wider text-slate-500'>
                                        Active Wallet
                                    </span>
                                </div>
                                <div className = 'w-full sm:w-72'>
                                    <Dropdown
                                        options = {walletOptions}
                                        selectedOption = {selectedWalletOption}
                                        onSelect = {(option) => handleWalletSwitch(String(option.value))}
                                    />
                                </div>
                            </div>
                        )
                    }

                    {/* GRAND TOTAL CARD */}
                    { activeWallet && (<WalletGTCard data = {grandTotalData} loading = {grandTotalLoading} />) }

                    {/* ACTIVE WALLET CARD */}
                    {
                        activeWallet ?
                        (
                            <div key = {activeWallet.id} className = 'bg-white rounded-2xl border border-slate-100 p-6 shadow-sm'>
                                <div className = 'flex justify-between items-center border-b border-slate-50 pb-4 mb-4'>
                                    <div>
                                        <h2 className = 'text-lg font-bold text-slate-800 tracking-tight'>{activeWallet.name}</h2>
                                        <p className = 'text-[11px] font-mono text-slate-400'>Wallet ID: {activeWallet.id.substring(0, 12)}...</p>
                                    </div>

                                    <Button
                                        onClick = {(e) => {
                                            e.stopPropagation();
                                            setAddAssetWalletId(activeWallet.id);
                                            setIsAddAssetModalOpen(true);
                                        }}
                                        className = 'text-xs bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 font-bold px-3 py-1.5 rounded-lg transition-colors border border-slate-200'
                                        variant = 'none'
                                        overrideBaseStyling
                                    >
                                        <span className = 'inline-flex items-center'><Plus size={15} />Add Asset</span>
                                    </Button>
                                </div>

                                <div className = 'grid grid-cols-1 md:grid-cols-2 gap-4'>
                                    {
                                        activeWallet.assets && activeWallet.assets.length > 0 ?
                                        (
                                            activeWallet.assets.map((asset) => {
                                                const isCardFocused = focusedAsset?.assetId === asset.id;

                                                return (
                                                    <div
                                                        key = {asset.id}
                                                        onClick = {() =>
                                                            setFocusedAsset({
                                                                walletId: activeWallet.id,
                                                                assetId: asset.id,
                                                                ticker: asset.ticker,
                                                                locale: asset.locale,
                                                            })
                                                        }
                                                        className = {`p-5 rounded-xl border transition-all cursor-pointer group ${
                                                            isCardFocused
                                                                ? 'bg-indigo-50/50 border-indigo-300 shadow-sm ring-1 ring-indigo-100'
                                                                : 'bg-slate-50/50 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                                                        }`}
                                                    >
                                                        <div className = 'flex justify-between items-start mb-4'>
                                                            <div>
                                                                <span className = 'px-2.5 py-1 bg-white border border-slate-200 text-xs font-bold text-slate-700 rounded-md uppercase tracking-wider'>
                                                                    {asset.ticker}
                                                                </span>
                                                                <p className = 'text-[10px] font-mono text-slate-400 mt-2'>
                                                                    Asset ID: {asset.id.substring(0, 12)}...
                                                                </p>
                                                            </div>
                                                            <span className = 'text-lg font-bold font-mono text-slate-900'>
                                                                {formatAssetDisplay(asset.ticker, asset.balance, asset.locale)}
                                                            </span>
                                                            <Button
                                                                onClick = {(e) => {
                                                                    e.stopPropagation();
                                                                    setRemoveAsset({ walletId: asset.walletId, ticker: asset.ticker });
                                                                    setIsRemoveAssetModalOpen(true);
                                                                }}
                                                                className = 'p-1 text-slate-400 hover:text-rose-500 transition-colors'
                                                                title = {`Remove ${asset.ticker}`}
                                                                variant = 'none'
                                                                overrideBaseStyling
                                                            >
                                                                <Trash2 size = {20} />
                                                            </Button>
                                                        </div>

                                                        <div className = 'grid grid-cols-2 gap-2 mt-2' onClick = {(e) => e.stopPropagation()}>
                                                            <Button
                                                                onClick = {() => openModal(activeWallet.id, asset.id, asset.ticker, TransactionType.Deposit)}
                                                                className = 'py-1.5 px-3 bg-white hover:bg-emerald-50 text-xs font-semibold text-emerald-600 rounded-lg border border-slate-200 hover:border-emerald-200 transition-colors'
                                                                variant = 'none'
                                                                overrideBaseStyling
                                                            >
                                                                Deposit
                                                            </Button>
                                                            <Button
                                                                onClick = {() => openModal(activeWallet.id, asset.id, asset.ticker, TransactionType.Withdrawal)}
                                                                className = 'py-1.5 px-3 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-600 rounded-lg border border-slate-200 hover:border-rose-200 transition-colors'
                                                                variant = 'none'
                                                                overrideBaseStyling
                                                            >
                                                                Withdraw
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) :
                                        (
                                            <div className = 'col-span-2 text-center py-6 bg-slate-50/50 rounded-xl border border-dashed border-slate-200'>
                                                <div className = 'text-3xl mb-2'>📭</div>
                                                <p className = 'text-sm text-slate-500 font-medium'>This wallet is empty.</p>
                                                <p className = 'text-[10px] text-slate-400 uppercase tracking-tighter mt-1'>
                                                    Deposit assets to see them here
                                                </p>
                                            </div>
                                        )
                                    }
                                </div>
                            </div>
                        ) :
                        (
                            <div className = 'text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200'>
                                <p className = 'text-slate-400 font-medium'>No active wallets found for this account.</p>
                            </div>
                        )
                    }
                </div>

                {/* RIGHT PORTION: SIDE-BY-SIDE INSIGHTS CONTAINER (Takes up 1/3 of space) */}
                <div className = 'bg-white rounded-2xl border border-slate-100 p-6 shadow-sm min-h-[400px] lg:sticky lg:top-6'>
                    {
                        focusedAsset ?
                        (
                            /* INJECTING CONTEXT OVER PURE PROP CONTRACTS BOUNDARIES */
                            <TransactionHistoryList 
                                walletId = {focusedAsset.walletId} 
                                assetId = {focusedAsset.assetId} 
                                ticker = {focusedAsset.ticker}
                                locale = {focusedAsset.locale}
                            />
                        ) :
                        (
                            /* COMPLEMENTARY PLACEHOLDER CALL TO ACTION CONTEXT */
                            <div className = 'h-full flex flex-col items-center justify-center text-center py-20 opacity-60'>
                                <div className = 'p-3 bg-indigo-50 text-indigo-600 rounded-full mb-3'>
                                    <svg xmlns = 'http://www.w3.org/2000/xl' fill = 'none' viewBox = '0 0 24 24' strokeWidth = {2} stroke = 'currentColor' className = 'w-5 h-5'>
                                        <path strokeLinecap = 'round' strokeLinejoin = 'round' d = 'M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z' />
                                    </svg>
                                </div>
                                <h3 className = 'text-sm font-bold text-slate-800 tracking-tight'>Ledger Insights Panel</h3>
                                <p className = 'text-xs text-slate-400 max-w-[200px] mt-1 mx-auto'>Select any active asset row card container to securely evaluate historical ledger logs in real-time.</p>
                            </div>
                        )
                    }
                </div>
            </div>
            {
                isTransactionModalOpen && selectedAsset && (
                    <TransactionModal 
                        isModalOpen = {isTransactionModalOpen}
                        walletId = {selectedAsset.walletId}
                        assetId = {selectedAsset.assetId}
                        ticker = {selectedAsset.ticker}
                        type = {transactionModalType}
                        onModalClose = {() => {
                            const targetWalletId = selectedAsset.walletId;
                            setIsTransactionModalOpen(false);
                            setSelectedAsset(null);
                            dispatch(fetchWalletGrandTotal(targetWalletId));
                        }}
                    />
                )
            }
            {
                isAddAssetModalOpen && addAssetWalletId && (
                    <AddAssetModal
                        isModalOpen = {isAddAssetModalOpen}
                        walletId = {addAssetWalletId}
                        onModalClose = {() => {
                            const targetWalletId = addAssetWalletId;
                            setIsAddAssetModalOpen(false);    
                            setAddAssetWalletId('');
                            dispatch(fetchWalletGrandTotal(targetWalletId));
                        }}
                    />
                )
            }
            {
                isRemoveAssetModalOpen && removeAsset && (
                    <RemoveAssetModal
                        isModalOpen = {isRemoveAssetModalOpen}
                        walletId = {removeAsset.walletId}
                        ticker = {removeAsset.ticker}
                        onModalClose = {() => {
                            const targetWalletId = removeAsset.walletId;
                            setIsRemoveAssetModalOpen(false);
                            setRemoveAsset(null);
                            dispatch(fetchWalletGrandTotal(targetWalletId));
                        }}
                    />
                )
            }
        </div>
    );
};


export default Dashboard;