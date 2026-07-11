import React, { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';

export interface ReceiptItemDto {
  orderCode: string;
  customerName?: string;
  customerPhone?: string;
  servicesRequested?: string;
  serviceFee: number;
  deliveryFee: number;
  commission: number;
  collectedAmount: number;
  totalCalculated: number;
  assignedEmployees: string;
  extraFeeAmount?: number;
  extraFeeType?: number;
}

export interface SettlementReceiptDto {
  receiptNumber: string;
  settlementDate: string;
  settledEntityName: string;
  totalAmountSettled: number;
  type?: string;
  items: ReceiptItemDto[];
}

interface SettlementReceiptDocumentProps {
  receiptData: SettlementReceiptDto | null;
}

const SettlementReceiptDocument = forwardRef<HTMLDivElement, SettlementReceiptDocumentProps>(
  ({ receiptData }, ref) => {
    const { t, i18n } = useTranslation();

    if (!receiptData) {
      return <div ref={ref} className="hidden" />;
    }

    const isDriver = receiptData.type === 'Driver' || receiptData.receiptNumber.includes('DRIVER');
    const formattedDate = new Date(receiptData.settlementDate).toLocaleDateString(i18n.language);

    const totalServiceFee = receiptData.items.reduce((sum, item) => sum + (item.serviceFee || 0), 0);
    const totalDelivery = receiptData.items.reduce((sum, item) => sum + (item.deliveryFee || 0), 0);
    const totalAdjustment = receiptData.items.reduce((sum, item) => {
      const adj = item.extraFeeType === 1 ? (item.extraFeeAmount || 0) : item.extraFeeType === 2 ? -(item.extraFeeAmount || 0) : 0;
      return sum + adj;
    }, 0);
    const totalCollected = receiptData.items.reduce((sum, item) => sum + (item.collectedAmount || 0), 0);
    const totalCommission = receiptData.items.reduce((sum, item) => sum + (item.commission || 0), 0);
    const totalNetAmount = receiptData.items.reduce((sum, item) => sum + (item.totalCalculated || 0), 0);

    return (
      <div 
        ref={ref} 
        className="bg-white text-black p-8 w-[210mm] min-h-[297mm] mx-auto"
        dir={i18n.dir()}
      >
        {/* Header */}
        <div className="flex justify-between items-start border-b-2 border-black pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-wider mb-2">INJAZ LOGISTICS</h1>
            <p className="text-sm text-gray-600">{t('officialSettlementReceipt')}</p>
          </div>
          <div className={i18n.dir() === 'rtl' ? 'text-left' : 'text-right'}>
            <h2 className="text-xl font-bold mb-1">{t('receipt')}</h2>
            <p className="text-sm"><strong>{t('no')}:</strong> {receiptData.receiptNumber}</p>
            <p className="text-sm">
              <strong>{t('date')}:</strong> <span className="font-sans">{formattedDate}</span>
            </p>
          </div>
        </div>

        {/* Settled Entity Info */}
        <div className="mb-8 p-4 bg-gray-50 border border-gray-200">
          <h3 className="text-lg font-bold mb-1 text-gray-700">{t('settledWith')}:</h3>
          <p className="text-2xl font-bold text-gray-900">{receiptData.settledEntityName}</p>
        </div>

        {/* Customer Details Block */}
        <div className="mb-8 p-4 bg-gray-50 border border-gray-200">
          <h3 className="text-lg font-bold mb-2 text-gray-700">{t('customerDetails')}:</h3>
          {receiptData.items.map((item, idx) => (
            <div key={idx} className="text-sm mb-1 text-gray-900">
              <span className="font-bold">{item.orderCode}:</span> {item.customerName || t('none')} - <span dir="ltr">{item.customerPhone || t('none')}</span>
            </div>
          ))}
        </div>

        {/* Items Table */}
        <table className="w-full text-start border-collapse mb-8">
          <thead>
            <tr className="border-b border-black">
              <th className="py-2 px-2 font-bold text-sm text-start">{t('orderCode')}</th>
              <th className="py-2 px-2 font-bold text-sm w-1/3 text-start">{t('servicesAndCrew')}</th>
              <th className="py-2 px-2 font-bold text-sm text-end">{t('serviceFee')}</th>
              <th className="py-2 px-2 font-bold text-sm text-end">{t('delivery')}</th>
              <th className="py-2 px-2 font-bold text-sm text-end">Adj</th>
              <th className="py-2 px-2 font-bold text-sm text-end">{t('collectedAmount')}</th>
              {!isDriver && <th className="py-2 px-2 font-bold text-sm text-end">{t('commission')}</th>}
              <th className="py-2 px-2 font-bold text-sm text-end">{t('netAmount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {receiptData.items.map((item, index) => (
              <tr key={index}>
                <td className="py-2 px-2 text-sm text-start">
                  <div className="font-mono font-bold mb-1">{item.orderCode}</div>
                </td>
                <td className="py-2 px-2 text-sm text-start">
                  <div className="text-xs text-gray-800 mb-1 line-clamp-1" title={item.servicesRequested}><strong>{t('svcs')}:</strong> {item.servicesRequested || '-'}</div>
                  <div className="text-xs text-gray-600 line-clamp-1" title={item.assignedEmployees}><strong>{t('crew')}:</strong> {item.assignedEmployees || '-'}</div>
                </td>
                <td className="py-2 px-2 text-sm text-end font-sans">${item.serviceFee.toFixed(2)}</td>
                <td className="py-2 px-2 text-sm text-end font-sans">${item.deliveryFee.toFixed(2)}</td>
                <td className="py-2 px-2 text-sm text-end font-sans">
                  {item.extraFeeAmount && item.extraFeeAmount > 0 ? (
                    <span className={item.extraFeeType === 1 ? 'text-green-600' : 'text-red-600'}>
                      {item.extraFeeType === 1 ? '+' : '-'}${item.extraFeeAmount.toFixed(2)}
                    </span>
                  ) : '-'}
                </td>
                <td className="py-2 px-2 text-sm text-end font-sans">${item.collectedAmount.toFixed(2)}</td>
                {!isDriver && <td className="py-2 px-2 text-sm text-end text-red-600 font-sans">-${item.commission.toFixed(2)}</td>}
                <td className="py-2 px-2 text-sm font-bold text-end font-sans">${item.totalCalculated.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-black font-bold bg-gray-50">
              <td colSpan={2} className="py-2 px-2 text-sm text-end pe-4">{t('totals', 'Totals')}</td>
              <td className="py-2 px-2 text-sm text-end font-sans">${totalServiceFee.toFixed(2)}</td>
              <td className="py-2 px-2 text-sm text-end font-sans">${totalDelivery.toFixed(2)}</td>
              <td className="py-2 px-2 text-sm text-end font-sans">
                {totalAdjustment !== 0 ? (
                  <span className={totalAdjustment > 0 ? 'text-green-600' : 'text-red-600'}>
                    {totalAdjustment > 0 ? '+' : '-'}${Math.abs(totalAdjustment).toFixed(2)}
                  </span>
                ) : '-'}
              </td>
              <td className="py-2 px-2 text-sm text-end font-sans">${totalCollected.toFixed(2)}</td>
              {!isDriver && <td className="py-2 px-2 text-sm text-end text-red-600 font-sans">-${totalCommission.toFixed(2)}</td>}
              <td className="py-2 px-2 text-sm text-end font-sans">${totalNetAmount.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        {/* Footer Totals */}
        <div className="flex justify-end border-t-2 border-black pt-4 mb-16">
          <div className="w-1/2">
            <div className="flex justify-between items-center text-xl">
              <span className="font-bold">{t('grandTotalSettled')}:</span>
              <span className="font-bold border-double border-b-4 border-black font-sans">
                ${receiptData.totalAmountSettled.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Signatures */}
        <div className="flex justify-between mt-16 pt-8">
          <div className="text-center w-64">
            <div className="border-b border-black mb-2 h-16"></div>
            <p className="text-sm font-bold">{t('authorizedSignature')}</p>
          </div>
          <div className="text-center w-64">
            <div className="border-b border-black mb-2 h-16"></div>
            <p className="text-sm font-bold">{t('receiverSignature')}</p>
          </div>
        </div>
      </div>
    );
  }
);

SettlementReceiptDocument.displayName = 'SettlementReceiptDocument';

export default SettlementReceiptDocument;
