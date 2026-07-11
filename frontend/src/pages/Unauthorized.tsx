import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Unauthorized: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 text-center">
      <div className="text-red-500 mb-6 flex justify-center">
        <ShieldAlert size={80} />
      </div>
      <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{t('accessDenied403')}</h1>
      <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
        {t('accessDeniedMessage')}
      </p>
      <Link 
        to="/" 
        className="inline-flex items-center px-6 py-3 bg-purple-600 text-white rounded-md shadow hover:bg-purple-700 transition-colors font-medium"
      >
        {t('returnToDashboard')}
      </Link>
    </div>
  );
};

export default Unauthorized;
