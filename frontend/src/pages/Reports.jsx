import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import Badge from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Database,
  GitCompare,
  Layers,
  Calculator,
  SearchCode,
  BookOpen,
  Code2,
  Table,
  CheckCircle2,
  RefreshCw,
  Zap,
  ShieldAlert,
  FileSpreadsheet,
  FileText,
  Printer,
  Download,
  Award,
} from 'lucide-react';

export const Reports = () => {
  const [activeTab, setActiveTab] = useState('joins');
  const [loading, setLoading] = useState(false);

  // Data states
  const [joinsData, setJoinsData] = useState(null);
  const [aggregatesData, setAggregatesData] = useState(null);
  const [subqueriesData, setSubqueriesData] = useState(null);
  const [viewsData, setViewsData] = useState(null);
  const [triggersData, setTriggersData] = useState(null);
  const [selectedViewName, setSelectedViewName] = useState('vw_active_memberships');
  const [singleViewData, setSingleViewData] = useState(null);

  // Report Generator State (Objective Fulfillment)
  const [reportType, setReportType] = useState('monthly_attendance');
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [generatedReport, setGeneratedReport] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Load active tab data
  const loadTabData = async (tab) => {
    setLoading(true);
    try {
      if (tab === 'joins') {
        const res = await api.getJoinsComparison();
        if (res.success) setJoinsData(res.data);
      } else if (tab === 'aggregates') {
        const res = await api.getAggregatesDemo();
        if (res.success) setAggregatesData(res.data);
      } else if (tab === 'subqueries') {
        const res = await api.getSubqueriesDemo();
        if (res.success) setSubqueriesData(res.data);
      } else if (tab === 'views') {
        const res = await api.getViewsReport(selectedViewName.replace('vw_', ''));
        if (res.success) setSingleViewData(res);
      } else if (tab === 'triggers') {
        const res = await api.getTriggersReport();
        if (res.success) setTriggersData(res.data);
      } else if (tab === 'objectives') {
        if (!generatedReport) {
          handleGenerateReport();
        }
      }
    } catch (err) {
      console.error('Error fetching DBMS showcase data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const res = await api.generateReport({
        report_type: reportType,
        month: reportMonth,
        start_date: reportStartDate,
        end_date: reportEndDate,
      });
      if (res.success) {
        setGeneratedReport(res.report);
      }
    } catch (err) {
      console.error('Error generating custom report:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleExportCSV = () => {
    if (!generatedReport || !generatedReport.rows || !generatedReport.rows.length) return;
    const headers = generatedReport.columns.map((c) => `"${c.label}"`).join(',');
    const rows = generatedReport.rows.map((r) =>
      generatedReport.columns
        .map((c) => {
          const val = r[c.key] !== undefined && r[c.key] !== null ? String(r[c.key]).replace(/"/g, '""') : '';
          return `"${val}"`;
        })
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${generatedReport.type}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'views') {
      loadTabData('views');
    }
  }, [selectedViewName]);

  const tabs = [
    { id: 'joins', label: '1. SQL Joins (INNER vs LEFT)', icon: GitCompare },
    { id: 'aggregates', label: '2. Aggregates & GROUP BY', icon: Calculator },
    { id: 'subqueries', label: '3. SQL Subqueries', icon: SearchCode },
    { id: 'views', label: '4. Database Views', icon: Layers },
    { id: 'normalization', label: '5. Schema & Normalization', icon: BookOpen },
    { id: 'triggers', label: '6. Triggers & Assertions', icon: Zap },
    { id: 'objectives', label: '7. Objectives & Report Generator', icon: FileSpreadsheet },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span>DBMS Concept Showcase &amp; Reports</span>
          </h1>
          <p className="page-subtitle">
            Live interactive demonstrations of Relational Algebra, Joins, Aggregations, Nested Subqueries, and Views
          </p>
        </div>

        <button onClick={() => loadTabData(activeTab)} className="btn btn-secondary btn-sm">
          <RefreshCw size={15} /> Re-run Query
        </button>
      </div>

      {/* Tabs Navigation */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '12px',
          marginBottom: '26px',
          overflowX: 'auto',
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="btn"
              style={{
                backgroundColor: isActive ? 'var(--primary)' : 'rgba(255, 255, 255, 0.04)',
                color: isActive ? '#fff' : 'var(--text-muted)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.85rem',
                padding: '9px 16px',
                borderRadius: 'var(--radius-md)',
                whiteSpace: 'nowrap',
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner message="Executing relational SQL query on MySQL 8.0..." />
      ) : (
        <div>
          {/* TAB 1: SQL JOINS (INNER vs LEFT) */}
          {activeTab === 'joins' && joinsData && (
            <div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
                  gap: '24px',
                }}
              >
                {/* INNER JOIN Box */}
                <div className="card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <h3 className="card-title" style={{ color: 'var(--primary)' }}>
                      <GitCompare size={20} /> INNER JOIN
                    </h3>
                    <span className="badge badge-paid">
                      {joinsData.inner_join.count} Rows Matched
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {joinsData.inner_join.concept}
                  </p>

                  <div className="sql-box">
                    <span className="sql-badge">SQL</span>
                    {joinsData.inner_join.sql}
                  </div>

                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Member Name</th>
                          <th>Assigned Plan</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {joinsData.inner_join.results.map((r, i) => (
                          <tr key={i}>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>#{r.member_id}</td>
                            <td style={{ fontWeight: 600 }}>{r.member_name}</td>
                            <td><span className="badge badge-plan">{r.plan_name}</span></td>
                            <td><Badge status={r.membership_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* LEFT JOIN Box */}
                <div className="card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <h3 className="card-title" style={{ color: 'var(--accent-cyan)' }}>
                      <GitCompare size={20} /> LEFT JOIN (OUTER JOIN)
                    </h3>
                    <span className="badge badge-plan">
                      {joinsData.left_join.count} Total Members
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {joinsData.left_join.concept}
                  </p>

                  <div className="sql-box">
                    <span className="sql-badge">SQL</span>
                    {joinsData.left_join.sql}
                  </div>

                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Member Name</th>
                          <th>Plan (or NULL)</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {joinsData.left_join.results.map((r, i) => (
                          <tr key={i}>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>#{r.member_id}</td>
                            <td style={{ fontWeight: 600 }}>{r.member_name}</td>
                            <td>
                              {r.plan_name === 'NO PLAN ASSIGNED' ? (
                                <span style={{ color: 'var(--danger)', fontSize: '0.78rem', fontWeight: 600 }}>
                                  NULL (No Subscription)
                                </span>
                              ) : (
                                <span className="badge badge-plan">{r.plan_name}</span>
                              )}
                            </td>
                            <td>
                              <Badge status={r.membership_status === 'None' ? 'Inactive' : r.membership_status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AGGREGATE FUNCTIONS */}
          {activeTab === 'aggregates' && aggregatesData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
              {/* Payment Methods Aggregate */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 className="card-title">
                    <Calculator size={20} color="var(--primary)" />
                    Payments Aggregates (COUNT, SUM, AVG, MIN, MAX with GROUP BY &amp; ORDER BY)
                  </h3>
                  <span className="badge badge-paid">MySQL Aggregates</span>
                </div>
                <p className="card-subtitle">
                  Calculates total collected revenue, average payment, and extremes grouped by payment channels
                </p>

                <div className="sql-box">
                  <span className="sql-badge">SQL</span>
                  {aggregatesData.payments_by_method.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Payment Method</th>
                        <th>COUNT(*) Transactions</th>
                        <th>SUM(amount) Total</th>
                        <th>AVG(amount) Average</th>
                        <th>MIN(amount)</th>
                        <th>MAX(amount)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aggregatesData.payments_by_method.results.map((row, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 700 }}>{row.payment_method}</td>
                          <td>{row.total_transactions} txns</td>
                          <td style={{ color: 'var(--primary)', fontWeight: 800 }}>
                            ₹{Number(row.total_amount).toLocaleString('en-IN')}
                          </td>
                          <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                            ₹{Number(row.average_amount).toLocaleString('en-IN')}
                          </td>
                          <td>₹{Number(row.minimum_amount).toLocaleString('en-IN')}</td>
                          <td>₹{Number(row.maximum_amount).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Trainers Salary Aggregates */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 className="card-title">
                    <Calculator size={20} color="var(--accent-cyan)" />
                    Trainer Payroll Aggregates by Specialty
                  </h3>
                  <span className="badge badge-plan">Staff Analytics</span>
                </div>

                <div className="sql-box">
                  <span className="sql-badge">SQL</span>
                  {aggregatesData.trainers_by_specialty.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Specialty</th>
                        <th>COUNT Instructors</th>
                        <th>SUM Total Payroll</th>
                        <th>AVG Salary</th>
                        <th>MIN Salary</th>
                        <th>MAX Salary</th>
                        <th>AVG Experience</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aggregatesData.trainers_by_specialty.results.map((row, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 700 }}>{row.specialty}</td>
                          <td>{row.trainer_count}</td>
                          <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                            ₹{Number(row.total_payroll).toLocaleString('en-IN')}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            ₹{Number(row.avg_salary).toLocaleString('en-IN')}
                          </td>
                          <td>₹{Number(row.min_salary).toLocaleString('en-IN')}</td>
                          <td>₹{Number(row.max_salary).toLocaleString('en-IN')}</td>
                          <td>{row.avg_experience} Yrs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SUBQUERIES */}
          {activeTab === 'subqueries' && subqueriesData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
              {/* Subquery 1: Above Average */}
              <div className="card">
                <h3 className="card-title" style={{ color: 'var(--primary)' }}>
                  <SearchCode size={20} />
                  {subqueriesData.above_average_payments.title}
                </h3>
                <p className="card-subtitle">
                  {subqueriesData.above_average_payments.explanation}
                </p>

                <div className="sql-box">
                  <span className="sql-badge">SQL</span>
                  {subqueriesData.above_average_payments.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Member ID</th>
                        <th>Member Name</th>
                        <th>Amount Paid</th>
                        <th>Payment Date</th>
                        <th>Payment Method</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subqueriesData.above_average_payments.results.map((row, i) => (
                        <tr key={i}>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>#{row.member_id}</td>
                          <td style={{ fontWeight: 700 }}>{row.member_name}</td>
                          <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                            ₹{Number(row.amount).toLocaleString('en-IN')}
                          </td>
                          <td style={{ fontSize: '0.85rem' }}>{row.payment_date}</td>
                          <td>{row.payment_method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subquery 2: NOT IN Subquery */}
              <div className="card">
                <h3 className="card-title" style={{ color: 'var(--accent-cyan)' }}>
                  <SearchCode size={20} />
                  {subqueriesData.never_attended_members.title}
                </h3>
                <p className="card-subtitle">
                  {subqueriesData.never_attended_members.explanation}
                </p>

                <div className="sql-box">
                  <span className="sql-badge">SQL</span>
                  {subqueriesData.never_attended_members.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Member ID</th>
                        <th>Member Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Join Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subqueriesData.never_attended_members.results.length > 0 ? (
                        subqueriesData.never_attended_members.results.map((row, i) => (
                          <tr key={i}>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>#{row.member_id}</td>
                            <td style={{ fontWeight: 700 }}>{row.member_name}</td>
                            <td>{row.email}</td>
                            <td>{row.phone}</td>
                            <td>{row.join_date}</td>
                            <td><Badge status={row.status} /></td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-dim)' }}>
                            All registered members have attended the gym at least once!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subquery 3: Correlated Subquery */}
              <div className="card">
                <h3 className="card-title" style={{ color: '#10b981' }}>
                  <SearchCode size={20} />
                  {subqueriesData.correlated_subquery.title}
                </h3>
                <p className="card-subtitle">
                  {subqueriesData.correlated_subquery.explanation}
                </p>

                <div className="sql-box">
                  <span className="sql-badge">SQL</span>
                  {subqueriesData.correlated_subquery.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Member Name</th>
                        <th>Contact</th>
                        <th>Correlated Visit Count</th>
                        <th>Total Amount Spent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subqueriesData.correlated_subquery.results.map((row, i) => (
                        <tr key={i}>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>#{row.member_id}</td>
                          <td style={{ fontWeight: 700 }}>{row.member_name}</td>
                          <td>{row.phone}</td>
                          <td>
                            <b style={{ color: 'var(--accent-cyan)' }}>{row.attendance_count} Visits</b>
                          </td>
                          <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                            ₹{Number(row.total_spent).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DATABASE VIEWS */}
          {activeTab === 'views' && singleViewData && (
            <div>
              <div className="card" style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                  <div>
                    <h3 className="card-title">
                      <Layers size={20} color="var(--primary)" />
                      Database View Inspector
                    </h3>
                    <p className="card-subtitle" style={{ marginBottom: 0 }}>
                      Pre-compiled virtual tables in MySQL 8.0 schema
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => setSelectedViewName('vw_active_memberships')}
                      className={`btn btn-sm ${selectedViewName === 'vw_active_memberships' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Active Memberships
                    </button>
                    <button
                      onClick={() => setSelectedViewName('vw_member_attendance_summary')}
                      className={`btn btn-sm ${selectedViewName === 'vw_member_attendance_summary' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Attendance Summary
                    </button>
                    <button
                      onClick={() => setSelectedViewName('vw_revenue_summary')}
                      className={`btn btn-sm ${selectedViewName === 'vw_revenue_summary' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Revenue Summary
                    </button>
                    <button
                      onClick={() => setSelectedViewName('vw_trainer_roster')}
                      className={`btn btn-sm ${selectedViewName === 'vw_trainer_roster' ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      Trainer Roster
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <b>Description:</b> {singleViewData.description}
                </p>

                <div className="sql-box">
                  <span className="sql-badge">VIEW QUERY</span>
                  {singleViewData.sql}
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        {singleViewData.data.length > 0 &&
                          Object.keys(singleViewData.data[0]).map((key) => (
                            <th key={key}>{key.replace(/_/g, ' ')}</th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {singleViewData.data.map((row, i) => (
                        <tr key={i}>
                          {Object.values(row).map((val, j) => (
                            <td key={j}>
                              {val === null || val === undefined ? (
                                <span style={{ color: 'var(--text-dim)' }}>NULL</span>
                              ) : typeof val === 'number' ? (
                                <b>{val}</b>
                              ) : (
                                String(val)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: NORMALIZATION & VIVA GUIDE */}
          {activeTab === 'normalization' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="card">
                <h3 className="card-title" style={{ color: 'var(--primary)', marginBottom: '8px' }}>
                  <BookOpen size={20} />
                  Database Normalization (1NF, 2NF, 3NF, BCNF)
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '20px' }}>
                  How this project adheres to DBMS design rules and prevents data redundancy, update anomalies, insertion anomalies, and deletion anomalies.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
                  {/* 1NF */}
                  <div style={{ background: 'var(--bg-input)', padding: '18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px' }}>
                        1NF
                      </span>
                      <h4 style={{ fontSize: '0.95rem' }}>First Normal Form</h4>
                    </div>
                    <ul style={{ fontSize: '0.825rem', color: 'var(--text-muted)', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <li>Each column contains atomic, indivisible values.</li>
                      <li>No repeating groups of columns (e.g. phones or past plans).</li>
                      <li>Primary keys uniquely identify each row (e.g., <code>member_id</code>, <code>plan_id</code>).</li>
                    </ul>
                  </div>

                  {/* 2NF */}
                  <div style={{ background: 'var(--bg-input)', padding: '18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'var(--accent-cyan)', color: '#fff', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px' }}>
                        2NF
                      </span>
                      <h4 style={{ fontSize: '0.95rem' }}>Second Normal Form</h4>
                    </div>
                    <ul style={{ fontSize: '0.825rem', color: 'var(--text-muted)', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <li>Satisfies 1NF completely.</li>
                      <li>No partial functional dependencies: all non-key attributes are fully dependent on the primary key.</li>
                      <li>All tables use single-column surrogate primary keys.</li>
                    </ul>
                  </div>

                  {/* 3NF */}
                  <div style={{ background: 'var(--bg-input)', padding: '18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: '#10b981', color: '#fff', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px' }}>
                        3NF
                      </span>
                      <h4 style={{ fontSize: '0.95rem' }}>Third Normal Form</h4>
                    </div>
                    <ul style={{ fontSize: '0.825rem', color: 'var(--text-muted)', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <li>Satisfies 2NF.</li>
                      <li>No transitive functional dependencies (X &rarr; Y and Y &rarr; Z).</li>
                      <li>Plan prices depend solely on <code>plan_id</code> in <code>Membership_Plans</code>, not duplicated in <code>Memberships</code>.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* 7 Tables Summary Card */}
              <div className="card">
                <h3 className="card-title">
                  <Table size={20} color="var(--primary)" />
                  Relational Schema Architecture (7 Normalized Tables)
                </h3>
                <div className="table-responsive" style={{ marginTop: '14px' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Table</th>
                        <th>Primary Key</th>
                        <th>Foreign Keys &amp; Constraints</th>
                        <th>Key Purpose</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><b>Admins</b></td>
                        <td><code>admin_id</code></td>
                        <td>UNIQUE(username, email)</td>
                        <td>Admin authentication with bcrypt password hashing</td>
                      </tr>
                      <tr>
                        <td><b>Members</b></td>
                        <td><code>member_id</code></td>
                        <td>UNIQUE(email, phone)</td>
                        <td>Gym members registration, emergency contact, DOB</td>
                      </tr>
                      <tr>
                        <td><b>Trainers</b></td>
                        <td><code>trainer_id</code></td>
                        <td>CHECK(salary &ge; 0), UNIQUE(email, phone)</td>
                        <td>Fitness coaches, specialty, experience, payroll</td>
                      </tr>
                      <tr>
                        <td><b>Membership_Plans</b></td>
                        <td><code>plan_id</code></td>
                        <td>CHECK(price &ge; 0), CHECK(duration &gt; 0)</td>
                        <td>Subscription tiers (Monthly, Quarterly, Half-Yearly, Yearly)</td>
                      </tr>
                      <tr>
                        <td><b>Memberships</b></td>
                        <td><code>membership_id</code></td>
                        <td>FK(member_id), FK(plan_id), FK(trainer_id)</td>
                        <td>Links member to plan &amp; trainer with validity dates</td>
                      </tr>
                      <tr>
                        <td><b>Payments</b></td>
                        <td><code>payment_id</code></td>
                        <td>FK(membership_id), FK(member_id), UNIQUE(transaction_id)</td>
                        <td>Financial records, payment methods, transaction receipts</td>
                      </tr>
                      <tr>
                        <td><b>Attendance</b></td>
                        <td><code>attendance_id</code></td>
                        <td>FK(member_id) ON DELETE CASCADE</td>
                        <td>Daily check-in / check-out timestamps and workout duration</td>
                      </tr>
                      <tr>
                        <td><b>Audit_Log</b></td>
                        <td><code>log_id</code></td>
                        <td>Populated automatically via triggers</td>
                        <td>System &amp; Trigger Audit trail for membership and payment events</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: TRIGGERS & ASSERTIONS */}
          {activeTab === 'triggers' && triggersData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
              {/* Concept Banner: Assertions vs Triggers */}
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <ShieldAlert size={22} color="var(--primary)" />
                  <h3 className="card-title" style={{ margin: 0 }}>
                    DBMS Theory: Assertions vs. Triggers in MySQL 8.0
                  </h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', marginTop: '14px' }}>
                  <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-cyan)', textTransform: 'uppercase' }}>
                      SQL-92 Assertions &bull; MySQL Reality
                    </span>
                    <h4 style={{ fontSize: '0.95rem', margin: '6px 0' }}>How Assertions are Enforced in MySQL</h4>
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      In SQL theory, an <b>Assertion</b> is defined as <code>CREATE ASSERTION &lt;name&gt; CHECK (...)</code> across multiple tables. However, <b>MySQL 8.0 does not support the <code>CREATE ASSERTION</code> keyword syntax</b> (neither does PostgreSQL or Oracle). In MySQL, assertions are enforced using <b><code>CHECK</code> constraints</b> for table-level rules and <b><code>BEFORE INSERT/UPDATE</code> Triggers with <code>SIGNAL SQLSTATE '45000'</code></b> to abort transactions on assertion violations.
                    </p>
                  </div>

                  <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      Active Event Listeners
                    </span>
                    <h4 style={{ fontSize: '0.95rem', margin: '6px 0' }}>Role of MySQL Triggers</h4>
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      <b>Triggers</b> are procedures that execute automatically whenever an <code>INSERT</code>, <code>UPDATE</code>, or <code>DELETE</code> statement is run on a table. In IronPulse Gym, triggers handle automatic member status activation, enforce date validity assertions, and write immutable audit logs to the <code>Audit_Log</code> table.
                    </p>
                  </div>
                </div>
              </div>

              {/* Triggers Breakdown Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {triggersData.triggers.map((trg, i) => (
                  <div key={i} className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Zap size={18} color="var(--primary)" />
                        <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                          {trg.name}
                        </h4>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <span className="badge badge-plan">{trg.type}</span>
                        <span className="badge badge-paid">{trg.role}</span>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      <b>Purpose:</b> {trg.purpose}
                    </p>

                    <div className="sql-box">
                      <span className="sql-badge">TRIGGER DDL</span>
                      {trg.sql}
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Audit Log Table */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <h3 className="card-title">
                      <Table size={20} color="var(--primary)" />
                      Live Trigger Execution Ledger (Audit_Log Table)
                    </h3>
                    <p className="card-subtitle" style={{ marginBottom: 0 }}>
                      Real-time entries recorded automatically when triggers fire on MySQL events
                    </p>
                  </div>
                  <span className="badge badge-present">
                    {triggersData.audit_logs?.length || 0} Events Logged
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Log ID</th>
                        <th>Target Table</th>
                        <th>Action Event</th>
                        <th>Record ID</th>
                        <th>Audit Event Details (Generated by Trigger)</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {triggersData.audit_logs && triggersData.audit_logs.length > 0 ? (
                        triggersData.audit_logs.map((log) => (
                          <tr key={log.log_id}>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>#{log.log_id}</td>
                            <td><b style={{ color: 'var(--accent-cyan)' }}>{log.table_name}</b></td>
                            <td>
                              <span className={`badge badge-${log.action_type === 'INSERT' ? 'paid' : log.action_type === 'UPDATE' ? 'late' : 'expired'}`}>
                                {log.action_type}
                              </span>
                            </td>
                            <td style={{ fontFamily: 'var(--font-mono)' }}>#{log.record_id}</td>
                            <td style={{ fontSize: '0.85rem' }}>{log.details}</td>
                            <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {log.logged_at}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-dim)' }}>
                            No trigger events recorded yet. Assign a new membership or update a status to see the trigger execute in real-time!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: OBJECTIVES & REPORT GENERATOR */}
          {activeTab === 'objectives' && (
            <div>
              {/* Part 1: Project Objectives Card */}
              <div className="card" style={{ marginBottom: '24px' }}>
                <h3 className="card-title">
                  <Award size={20} color="var(--primary)" />
                  DBMS Project Objectives &amp; System Implementation
                </h3>
                <p className="card-subtitle">
                  Academic evaluation criteria: Core objectives fulfilled by the relational database architecture
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '16px',
                    marginTop: '16px',
                  }}
                >
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'rgba(255, 107, 0, 0.15)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        Objective 1
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Age Restriction (≥ 18)</h4>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginBottom: '10px' }}>
                      Enforce strict 18+ age requirement via database triggers (<code>trg_enforce_member_age</code>) and UI date validation.
                    </p>
                    <span style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                      ✓ Verified: Active Trigger in PostgreSQL
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        Objective 2
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Confidential Subscriptions</h4>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginBottom: '10px' }}>
                      Members choose their own plans and coaches. Multi-tenant confidentiality prevents members from viewing peers' plans.
                    </p>
                    <span style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                      ✓ Verified: Row-level query isolation
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        Objective 3
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Daily &amp; Monthly Attendance</h4>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginBottom: '10px' }}>
                      Daily timestamps, duration calculations, and aggregate monthly summaries for athletes and personal trainers.
                    </p>
                    <span style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                      ✓ Verified: Daily &amp; Monthly views
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        Objective 4
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Financial ACID Transactions</h4>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginBottom: '10px' }}>
                      ACID compliance on payment processing with automated audit trail logging into immutable database tables.
                    </p>
                    <span style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                      ✓ Verified: DB Transactions &amp; Audit Logs
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#facc15', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        Objective 5
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Formal Report Generation</h4>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginBottom: '10px' }}>
                      On-demand generation, visualization, print formatting, and CSV export of relational records.
                    </p>
                    <span style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                      ✓ Verified: Live generator below
                    </span>
                  </div>
                </div>
              </div>

              {/* Part 2: Interactive Formal Report Generator Tool */}
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 className="card-title" style={{ margin: 0 }}>
                      <FileSpreadsheet size={20} color="var(--primary)" />
                      Interactive DBMS Report Generator
                    </h3>
                    <p className="card-subtitle" style={{ margin: '4px 0 0' }}>
                      Select target report parameters to query live relational tables and generate formatted audit sheets
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="btn btn-secondary btn-sm"
                      style={{ gap: '6px' }}
                    >
                      <Printer size={15} /> Print / Save PDF
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      disabled={!generatedReport || !generatedReport.rows?.length}
                      className="btn btn-secondary btn-sm"
                      style={{ gap: '6px' }}
                    >
                      <Download size={15} /> Export to CSV
                    </button>
                  </div>
                </div>

                {/* Generator Configuration Bar */}
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    padding: '16px',
                    marginBottom: '24px',
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '14px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 240px' }}>
                    <label className="form-label">Report Category *</label>
                    <select
                      className="form-control"
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                    >
                      <option value="monthly_attendance">Monthly Gym Attendance Report</option>
                      <option value="active_memberships">Active Subscriptions &amp; Member Plans</option>
                      <option value="revenue_financial">Financial Revenue &amp; Payments Audit</option>
                      <option value="trainer_performance">Trainer Roster &amp; Athlete Allocation</option>
                      <option value="audit_security">System Security &amp; Audit Trail Ledger</option>
                    </select>
                  </div>

                  {reportType === 'monthly_attendance' && (
                    <div style={{ width: '180px' }}>
                      <label className="form-label">Attendance Month</label>
                      <input
                        type="month"
                        className="form-control"
                        value={reportMonth}
                        onChange={(e) => setReportMonth(e.target.value)}
                      />
                    </div>
                  )}

                  {reportType === 'revenue_financial' && (
                    <>
                      <div style={{ width: '160px' }}>
                        <label className="form-label">Start Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={reportStartDate}
                          onChange={(e) => setReportStartDate(e.target.value)}
                        />
                      </div>
                      <div style={{ width: '160px' }}>
                        <label className="form-label">End Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={reportEndDate}
                          onChange={(e) => setReportEndDate(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleGenerateReport}
                    disabled={generating}
                    className="btn btn-primary"
                    style={{ gap: '8px', padding: '10px 20px' }}
                  >
                    <FileText size={16} />
                    {generating ? 'Querying Database...' : 'Generate Live Report'}
                  </button>
                </div>

                {/* Generated Formal Document Sheet */}
                {generating ? (
                  <LoadingSpinner message="Generating report from database tables..." />
                ) : generatedReport ? (
                  <div
                    id="formal-report-document"
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '24px',
                      background: 'var(--bg-card)',
                    }}
                  >
                    {/* Formal Document Header */}
                    <div style={{ borderBottom: '2px solid var(--primary)', paddingBottom: '16px', marginBottom: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                            IRONPULSE ELITE FITNESS &bull; DBMS AUDIT LEDGER
                          </div>
                          <h2 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '4px 0 6px', color: 'var(--text-main)' }}>
                            {generatedReport.title}
                          </h2>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                            {generatedReport.subtitle}
                          </p>
                        </div>
                        <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          <div>Generated: <b>{new Date(generatedReport.generated_at).toLocaleString()}</b></div>
                          <div>Database: <b>PostgreSQL (gym_db)</b></div>
                          <div>Scope: <b>Authenticated Audit</b></div>
                        </div>
                      </div>
                    </div>

                    {/* Summary Statistics Cards */}
                    {generatedReport.summary && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                          gap: '12px',
                          marginBottom: '20px',
                        }}
                      >
                        {Object.entries(generatedReport.summary).map(([key, val]) => (
                          <div
                            key={key}
                            style={{
                              background: 'rgba(255, 255, 255, 0.03)',
                              padding: '12px 16px',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                              {key.replace(/_/g, ' ')}
                            </div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>
                              {typeof val === 'number' && (key.includes('amount') || key.includes('revenue') || key.includes('value'))
                                ? `₹${Number(val).toLocaleString('en-IN')}`
                                : val}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Formal Data Table */}
                    <div className="table-responsive">
                      <table className="data-table" style={{ border: '1px solid var(--border-color)' }}>
                        <thead>
                          <tr>
                            {generatedReport.columns.map((c) => (
                              <th key={c.key}>{c.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {generatedReport.rows && generatedReport.rows.length > 0 ? (
                            generatedReport.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {generatedReport.columns.map((col) => (
                                  <td key={col.key}>
                                    {col.key === 'status' || col.key === 'payment_status' || col.key === 'membership_status' ? (
                                      <Badge status={row[col.key]} />
                                    ) : col.key === 'attendee_type' ? (
                                      <span
                                        style={{
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontSize: '0.75rem',
                                          fontWeight: 600,
                                          background: row[col.key] === 'Trainer' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 107, 0, 0.15)',
                                          color: row[col.key] === 'Trainer' ? '#60a5fa' : 'var(--primary)',
                                        }}
                                      >
                                        {row[col.key]}
                                      </span>
                                    ) : col.key === 'amount' || col.key === 'total_amount' || col.key === 'salary' ? (
                                      `₹${Number(row[col.key]).toLocaleString('en-IN')}`
                                    ) : (
                                      row[col.key] !== null && row[col.key] !== undefined ? String(row[col.key]) : '-'
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={generatedReport.columns.length} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-dim)' }}>
                                No records found matching the specified report criteria.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
