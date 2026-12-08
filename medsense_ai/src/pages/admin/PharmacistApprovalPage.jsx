import React, { useState, useEffect } from 'react';
import adminService from '../../services/adminService';
import Button from '../../components/common/Button';

export default function PharmacistApprovalPage() {
  const [pharmacists, setPharmacists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [filter, setFilter] = useState('pending'); // 'pending', 'approved', 'all'
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    loadPharmacists();
  }, [filter]);

  const loadPharmacists = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getAllPharmacists(filter);
      setPharmacists(data.data.pharmacists);
    } catch (err) {
      console.error('Failed to load pharmacists:', err);
      setError('Failed to load pharmacist list');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId, fullName) => {
    if (!confirm(`Approve pharmacist: ${fullName}?`)) return;

    try {
      setActionLoading(prev => ({ ...prev, [userId]: 'approving' }));
      await adminService.approvePharmacist(userId);
      setSuccess(`${fullName} has been approved successfully!`);
      loadPharmacists();
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      console.error('Approve failed:', err);
      setError(`Failed to approve ${fullName}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  const handleReject = async (userId, fullName) => {
    const reason = prompt(`Reason for rejecting ${fullName}:`);
    if (reason === null) return; // User cancelled

    try {
      setActionLoading(prev => ({ ...prev, [userId]: 'rejecting' }));
      await adminService.rejectPharmacist(userId, reason);
      setSuccess(`${fullName} has been rejected.`);
      loadPharmacists();
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      console.error('Reject failed:', err);
      setError(`Failed to reject ${fullName}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  const handleRevoke = async (userId, fullName) => {
    const reason = prompt(`Reason for revoking access for ${fullName}:`);
    if (reason === null) return;

    if (!confirm(`Are you sure you want to revoke access for ${fullName}? This will deactivate their account.`)) return;

    try {
      setActionLoading(prev => ({ ...prev, [userId]: 'revoking' }));
      await adminService.revokePharmacist(userId, reason);
      setSuccess(`Access revoked for ${fullName}.`);
      loadPharmacists();
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      console.error('Revoke failed:', err);
      setError(`Failed to revoke access for ${fullName}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ marginBottom: '10px' }}>Pharmacist Management</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          Review and manage pharmacist registrations
        </p>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <Button
            variant={filter === 'pending' ? 'primary' : 'outline'}
            onClick={() => setFilter('pending')}
          >
            Pending Approval
          </Button>
          <Button
            variant={filter === 'approved' ? 'primary' : 'outline'}
            onClick={() => setFilter('approved')}
          >
            Approved
          </Button>
          <Button
            variant={filter === 'all' ? 'primary' : 'outline'}
            onClick={() => setFilter('all')}
          >
            All
          </Button>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div style={{
            padding: '15px',
            background: '#d1fae5',
            color: '#065f46',
            borderRadius: '6px',
            marginBottom: '20px'
          }}>
            {success}
          </div>
        )}

        {error && (
          <div style={{
            padding: '15px',
            background: '#fee2e2',
            color: '#991b1b',
            borderRadius: '6px',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          Loading pharmacists...
        </div>
      )}

      {/* Empty State */}
      {!loading && pharmacists.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: '#f9fafb',
          borderRadius: '8px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '15px' }}>📋</div>
          <h3 style={{ marginBottom: '10px' }}>No Pharmacists Found</h3>
          <p style={{ color: '#666' }}>
            {filter === 'pending' && 'There are no pending pharmacist approvals.'}
            {filter === 'approved' && 'No approved pharmacists yet.'}
            {filter === 'all' && 'No pharmacist registrations found.'}
          </p>
        </div>
      )}

      {/* Pharmacist List */}
      {!loading && pharmacists.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {pharmacists.map((pharmacist) => (
            <div
              key={pharmacist.id}
              style={{
                background: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0 }}>{pharmacist.fullName}</h3>
                  {pharmacist.isApproved && (
                    <span style={{
                      padding: '4px 12px',
                      background: '#d1fae5',
                      color: '#065f46',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      Approved
                    </span>
                  )}
                  {!pharmacist.isApproved && pharmacist.isEmailVerified && (
                    <span style={{
                      padding: '4px 12px',
                      background: '#fef3c7',
                      color: '#92400e',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      Pending
                    </span>
                  )}
                  {!pharmacist.isActive && (
                    <span style={{
                      padding: '4px 12px',
                      background: '#fee2e2',
                      color: '#991b1b',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      Inactive
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', color: '#666', fontSize: '14px' }}>
                  <div>
                    <strong>Email:</strong> {pharmacist.email}
                  </div>
                  <div>
                    <strong>Phone:</strong> {pharmacist.phone || 'N/A'}
                  </div>
                  <div>
                    <strong>License:</strong> {pharmacist.licenseNumber || 'N/A'}
                  </div>
                  <div>
                    <strong>Location:</strong> {pharmacist.city && pharmacist.province ? `${pharmacist.city}, ${pharmacist.province}` : 'N/A'}
                  </div>
                  <div>
                    <strong>Registered:</strong> {formatDate(pharmacist.createdAt)}
                  </div>
                  <div>
                    <strong>Role:</strong> {pharmacist.role}
                  </div>
                </div>

                {pharmacist.address && (
                  <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                    <strong>Address:</strong> {pharmacist.address}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '10px', marginLeft: '20px' }}>
                {!pharmacist.isApproved && pharmacist.isEmailVerified && (
                  <>
                    <Button
                      variant="primary"
                      onClick={() => handleApprove(pharmacist.id, pharmacist.fullName)}
                      disabled={actionLoading[pharmacist.id]}
                      style={{ minWidth: '100px' }}
                    >
                      {actionLoading[pharmacist.id] === 'approving' ? 'Approving...' : 'Approve'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleReject(pharmacist.id, pharmacist.fullName)}
                      disabled={actionLoading[pharmacist.id]}
                      style={{ minWidth: '100px', borderColor: '#ef4444', color: '#ef4444' }}
                    >
                      {actionLoading[pharmacist.id] === 'rejecting' ? 'Rejecting...' : 'Reject'}
                    </Button>
                  </>
                )}

                {pharmacist.isApproved && pharmacist.isActive && (
                  <Button
                    variant="outline"
                    onClick={() => handleRevoke(pharmacist.id, pharmacist.fullName)}
                    disabled={actionLoading[pharmacist.id]}
                    style={{ minWidth: '120px', borderColor: '#f59e0b', color: '#f59e0b' }}
                  >
                    {actionLoading[pharmacist.id] === 'revoking' ? 'Revoking...' : 'Revoke Access'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
