import React, { useState, useEffect } from 'react';
import { paymentAPI } from '../api';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

export default function SubscriptionPage() {
  const [plans, setPlans] = useState([]);
  const [subStatus, setSubStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const { user, refreshUser } = useAuthStore();

  useEffect(() => {
    Promise.all([paymentAPI.getPlans(), paymentAPI.getSubscriptionStatus()])
      .then(([plansRes, statusRes]) => {
        setPlans(plansRes.data.plans);
        setSubStatus(statusRes.data);
      })
      .catch(() => toast.error('Failed to load plans.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubscribe(planId) {
    setPaying(true);
    try {
      const { data } = await paymentAPI.createOrder(planId);
      const options = {
        key: data.key,
        amount: data.order.amount,
        currency: 'INR',
        name: 'PharmaLink',
        description: `${planId === 'annual' ? 'Annual' : 'Monthly'} Plan`,
        order_id: data.order.id,
        handler: async (response) => {
          try {
            await paymentAPI.verifyPayment({ ...response, plan: planId });
            await refreshUser();
            toast.success('🎉 Payment successful! Your account is now active.');
          } catch { toast.error('Payment verification failed. Contact support.'); }
        },
        prefill: { name: user?.name, email: user?.email, contact: user?.mobile },
        theme: { color: '#00b86b' },
        modal: { ondismiss: () => setPaying(false) },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to initiate payment.');
    } finally { setPaying(false); }
  }

  if (loading) return <div style={{textAlign:'center',paddingTop:60}}><div className="spinner"/></div>;

  const isActive = subStatus?.isActive;
  const daysLeft = subStatus?.daysLeft;

  return (
    <div style={{maxWidth:700,margin:'0 auto'}}>
      {/* Current status */}
      {subStatus?.subscription && (
        <div className="card mb-6" style={{background:isActive?'linear-gradient(135deg,#e6f9f0,#f0fdf7)':'linear-gradient(135deg,#fff5f5,#fff)'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12}}>
            <div>
              <div style={{fontWeight:800,fontSize:17,marginBottom:4}}>
                {isActive ? '✅ Subscription Active' : '❌ Subscription Expired'}
              </div>
              <div className="txt-sm txt-m">
                Plan: <strong>{subStatus.subscription.plan}</strong> · 
                {isActive ? ` ${daysLeft} days remaining` : ' Please renew to continue listing products'}
              </div>
            </div>
            <span className={`status ${isActive?'s-active':'s-inactive'}`}>{isActive?'active':'expired'}</span>
          </div>
        </div>
      )}

      {/* Trial banner */}
      {subStatus?.subscription?.status === 'trial' && (
        <div style={{background:'linear-gradient(135deg,#fef9c3,#fffbeb)',border:'1px solid #fde68a',borderRadius:12,padding:'16px 20px',marginBottom:20,display:'flex',gap:12}}>
          <span style={{fontSize:24}}>⏳</span>
          <div>
            <div style={{fontWeight:700,fontSize:15,color:'#92400e',marginBottom:4}}>Free Trial — {daysLeft} days remaining</div>
            <div className="txt-sm" style={{color:'#78350f'}}>You're on the 30-day free trial. Subscribe before it expires to keep your listings visible to retailers.</div>
          </div>
        </div>
      )}

      <div style={{fontWeight:800,fontSize:20,marginBottom:6}}>Choose Your Plan</div>
      <p className="txt-sm txt-m mb-6">Retailers are always FREE. Only agencies pay a small fee to list products.</p>

      <div className="grid-2">
        {plans.map(plan => (
          <div key={plan.id} className="card" style={{border:`2px solid ${plan.id==='annual'?'var(--green)':'var(--border)'}`,position:'relative',overflow:'hidden'}}>
            {plan.id === 'annual' && (
              <div style={{position:'absolute',top:12,right:-20,background:'var(--green)',color:'#fff',fontSize:10,fontWeight:700,padding:'4px 30px',transform:'rotate(45deg)',letterSpacing:.5}}>BEST VALUE</div>
            )}
            <div style={{fontWeight:800,fontSize:18,marginBottom:4}}>{plan.name}</div>
            <div style={{display:'flex',alignItems:'baseline',gap:4,marginBottom:4}}>
              <span style={{fontWeight:900,fontSize:32,color:'var(--green)'}}>₹{plan.price}</span>
              <span className="txt-m txt-sm">/{plan.period}</span>
            </div>
            {plan.savings && <div style={{fontSize:12,color:'var(--green)',fontWeight:600,marginBottom:12}}>Save ₹{plan.savings} vs monthly</div>}
            <div style={{marginBottom:20}}>
              {plan.features.map(f=>(
                <div key={f} style={{display:'flex',gap:8,marginBottom:7,fontSize:13}}>
                  <span style={{color:'var(--green)',fontWeight:700,flexShrink:0}}>✓</span>
                  <span>{f}</span>
                </div>
              ))}
            </div>
            <button
              className={`btn btn-full btn-lg${plan.id==='annual'?' btn-p':' btn-o'}`}
              onClick={() => handleSubscribe(plan.id)}
              disabled={paying}>
              {paying ? 'Processing...' : `Subscribe — ₹${plan.price}/${plan.period}`}
            </button>
          </div>
        ))}
      </div>

      <div style={{marginTop:24,padding:'16px 20px',background:'var(--stone)',borderRadius:12}}>
        <div style={{fontWeight:700,fontSize:14,marginBottom:8}}>Payment secured by Razorpay</div>
        <div className="txt-sm txt-m">We accept UPI, Net Banking, Credit/Debit Cards, and Wallets. All payments are encrypted and secure. Cancel anytime.</div>
      </div>
    </div>
  );
}
