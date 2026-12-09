import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { ServiceItem } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';

export const ServicesPage: React.FC = () => {
  const [services, setServices] = useState<ServiceItem[]>([]);

  useEffect(() => {
    apiRequest<{ services: ServiceItem[] }>('/public/services')
      .then((d) => setServices(d.services))
      .catch(console.error);
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-3xl mb-12">
          <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">
            Commercial Post-Production
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-white mt-2">
            Professional Video Editing Services
          </h1>
          <p className="text-zinc-400 mt-4">
            Studio-grade editing, motion graphics, DaVinci Resolve color grading, and monthly social media production retainers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((srv) => {
            const features = Array.isArray(srv.features_json)
              ? srv.features_json
              : typeof srv.features_json === 'string'
              ? JSON.parse(srv.features_json || '[]')
              : [];

            return (
              <div key={srv.id} className="luxury-card luxury-card-hover p-6 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-purple-600/15 text-purple-300 font-semibold">
                    From {formatCurrency(srv.starting_price)}
                  </span>
                </div>
                <h2 className="font-display font-bold text-xl text-white">{srv.title}</h2>
                <p className="text-sm text-zinc-400 mt-2">{srv.description || srv.short_description}</p>

                <ul className="mt-5 space-y-2 flex-1">
                  {features.map((f: string, idx: number) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-zinc-300">
                      <Check className="w-4 h-4 text-purple-400 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{srv.delivery_time}</span>
                  <Link
                    to={`/contact?service=${encodeURIComponent(srv.title)}`}
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    Book Service <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PublicLayout>
  );
};
