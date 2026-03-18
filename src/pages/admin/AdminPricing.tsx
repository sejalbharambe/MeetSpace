import { useState } from 'react';
import { motion } from 'framer-motion';

interface PricingPlan {
  plan: string;
  name: string;
  price: number;
  features: string[];
  isActive: boolean;
}

export default function AdminPricing() {
  const [plans, setPlans] = useState<PricingPlan[]>([
    {
      plan: 'free',
      name: 'Free',
      price: 0,
      features: ['40 min meeting limit', 'Up to 5 meetings per month', 'Basic video quality', 'Screen sharing'],
      isActive: true
    },
    {
      plan: 'pro',
      name: 'Pro',
      price: 199,
      features: ['Unlimited meeting duration', 'Up to 50 meetings per month', 'HD video quality', 'Screen sharing', 'Meeting recording', 'Priority support'],
      isActive: true
    },
    {
      plan: 'premium',
      name: 'Premium',
      price: 499,
      features: ['Unlimited meeting duration', 'Unlimited meetings', '4K video quality', 'Screen sharing', 'Meeting recording', 'AI meeting summary', 'Custom branding', '24/7 Priority support'],
      isActive: true
    }
  ]);

  const [editingPlan, setEditingPlan] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [newFeature, setNewFeature] = useState('');

  const handleSavePrice = (planId: string) => {
    setPlans(plans.map(p => 
      p.plan === planId ? { ...p, price: Number(editPrice) } : p
    ));
    setEditingPlan(null);
    setEditPrice('');
  };

  const handleAddFeature = (planId: string) => {
    if (!newFeature.trim()) return;
    setPlans(plans.map(p => 
      p.plan === planId ? { ...p, features: [...p.features, newFeature] } : p
    ));
    setNewFeature('');
  };

  const handleRemoveFeature = (planId: string, featureIndex: number) => {
    setPlans(plans.map(p => 
      p.plan === planId ? { ...p, features: p.features.filter((_, i) => i !== featureIndex) } : p
    ));
  };

  const handleToggleActive = (planId: string) => {
    setPlans(plans.map(p => 
      p.plan === planId ? { ...p, isActive: !p.isActive } : p
    ));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Pricing Control</h1>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          Save All Changes
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, index) => (
          <motion.div
            key={plan.plan}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`bg-white rounded-xl border-2 p-6 ${
              plan.plan === 'premium' ? 'border-blue-500' : 'border-gray-200'
            } ${!plan.isActive ? 'opacity-60' : ''}`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={plan.isActive}
                  onChange={() => handleToggleActive(plan.plan)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Price */}
            <div className="mb-6">
              {editingPlan === plan.plan ? (
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter price"
                  />
                  <button
                    onClick={() => handleSavePrice(plan.plan)}
                    className="px-3 py-2 bg-green-600 text-white rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingPlan(null)}
                    className="px-3 py-2 bg-gray-300 text-gray-700 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-3xl font-bold text-gray-900">
                    {plan.price === 0 ? 'Free' : `₹${plan.price}`}
                  </span>
                  {plan.price > 0 && <span className="text-gray-500">/month</span>}
                  <button
                    onClick={() => {
                      setEditingPlan(plan.plan);
                      setEditPrice(plan.price.toString());
                    }}
                    className="ml-2 p-1 text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Features */}
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-700">Features:</p>
              <ul className="space-y-2">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-center justify-between group">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                    <button
                      onClick={() => handleRemoveFeature(plan.plan, featureIndex)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:text-red-700 transition-opacity"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Add Feature */}
              <div className="flex gap-2 mt-4">
                <input
                  type="text"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg"
                  placeholder="Add feature..."
                  onKeyPress={(e) => e.key === 'Enter' && handleAddFeature(plan.plan)}
                />
                <button
                  onClick={() => handleAddFeature(plan.plan)}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Plan Stats */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Active Subscribers</span>
                <span className="font-medium text-gray-900">
                  {plan.plan === 'free' ? '1,234' : plan.plan === 'pro' ? '456' : '123'}
                </span>
              </div>
              <div className="flex justify-between text-sm mt-2">
                <span className="text-gray-500">Monthly Revenue</span>
                <span className="font-medium text-gray-900">
                  ₹{(plan.price * (plan.plan === 'free' ? 0 : plan.plan === 'pro' ? 456 : 123)).toLocaleString()}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Pricing History */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Pricing Change History</h2>
        <div className="space-y-3">
          {[
            { date: '2024-01-15', plan: 'Pro', oldPrice: 149, newPrice: 199, changedBy: 'Hubba Gamer' },
            { date: '2024-01-10', plan: 'Premium', oldPrice: 399, newPrice: 499, changedBy: 'Hubba Gamer' },
            { date: '2024-01-01', plan: 'Pro', oldPrice: 99, newPrice: 149, changedBy: 'Hubba Gamer' }
          ].map((change, index) => (
            <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div>
                <span className="font-medium text-gray-900">{change.plan} Plan</span>
                <span className="text-gray-500 mx-2">→</span>
                <span className="text-red-500 line-through">₹{change.oldPrice}</span>
                <span className="text-gray-500 mx-1">to</span>
                <span className="text-green-600 font-medium">₹{change.newPrice}</span>
              </div>
              <div className="text-sm text-gray-500">
                {change.date} by {change.changedBy}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
