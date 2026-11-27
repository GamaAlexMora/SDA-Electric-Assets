import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { updateRiskAnalysis } from '../services/firestore/riskAnalysisService';
import { 
  X, 
  Edit3, 
  Eye, 
  Calendar, 
  FileText, 
  Layers, 
  Save, 
  Loader2, 
  ChevronDown, 
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function RiskAnalysisDetailModal({ 
  document: docItem, 
  onClose, 
  onUpdated,
  onOpenPdf 
}) {
  const { user, esAdmin } = useAuth();
  // Mismo criterio que firestore.rules: admin o quien subió el documento.
  const puedeEditar = esAdmin || (docItem?.subidoPor && docItem.subidoPor === user?.uid);
  const [mode, setMode] = useState('view'); // 'view' | 'edit'
  const [titulo, setTitulo] = useState(docItem?.titulo || docItem?.fileName || '');
  const [selectedDeviceIds, setSelectedDeviceIds] = useState(docItem?.deviceIds || []);
  
  // Catálogos completos
  const [allDevices, setAllDevices] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  
  // Estados de acción
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState(null);
  const [collapsedZones, setCollapsedZones] = useState({});

  // Carga de catálogo de zonas y dispositivos para cruzar información
  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      try {
        setLoadingCatalog(true);
        
        // 1. Obtener Zonas y armar mapa { [id]: nombre }
        const zonasSnap = await getDocs(collection(db, 'zonas'));
        const zMap = {};
        zonasSnap.docs.forEach(d => {
          zMap[d.id] = d.data().nombre || 'Zona sin nombre';
        });

        // 2. Obtener todos los Dispositivos
        const devSnap = await getDocs(collection(db, 'dispositivos'));
        const devs = devSnap.docs.map(d => ({
          id: d.id,
          ...d.data(),
          zonaNombre: zMap[d.data().zonaId] || 'Sin Zona Asignada'
        }));

        if (isMounted) {
          setAllDevices(devs);
          setLoadingCatalog(false);
        }
      } catch (err) {
        console.error("Error al cargar catálogo:", err);
        if (isMounted) {
          setFeedbackError("No se pudieron cargar los datos de zonas y dispositivos.");
          setLoadingCatalog(false);
        }
      }
    }

    loadCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  // El padre monta este modal con key={document.id}: abrir otro documento
  // remonta el componente y reinicia su estado local, sin un efecto que
  // además borraba el mensaje de éxito justo después de guardar.

  // Formato de fecha de creación
  const formattedDate = docItem?.uploadedAt?.toDate
    ? new Date(docItem.uploadedAt.toDate()).toLocaleString('es-MX', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Fecha no disponible';

  // ==========================================
  // LÓGICA ESTRICTA PARA MODO 'VER'
  // Únicamente se filtran los dispositivos que están vinculados al documento actual.
  // ==========================================
  const linkedDevices = allDevices.filter(dev => 
    selectedDeviceIds.includes(dev.id)
  );

  // Manejo de selección en Modo 'Editar'
  const handleToggleDevice = (deviceId) => {
    setSelectedDeviceIds(prev => 
      prev.includes(deviceId)
        ? prev.filter(id => id !== deviceId)
        : [...prev, deviceId]
    );
  };

  const toggleZoneCollapse = (zoneName) => {
    setCollapsedZones(prev => ({
      ...prev,
      [zoneName]: !prev[zoneName]
    }));
  };

  // Agrupación de todos los dispositivos por zona para Modo 'Editar'
  const devicesByZone = allDevices.reduce((acc, dev) => {
    const zoneName = dev.zonaNombre || 'Sin Zona Asignada';
    if (!acc[zoneName]) acc[zoneName] = [];
    acc[zoneName].push(dev);
    return acc;
  }, {});

  // Guardar cambios en Firestore
  const handleSaveChanges = async () => {
    if (!titulo.trim()) {
      setFeedbackError("El nombre del documento es obligatorio.");
      return;
    }
    if (selectedDeviceIds.length === 0) {
      setFeedbackError("Debe mantener al menos un dispositivo vinculado.");
      return;
    }

    setIsSaving(true);
    setFeedbackError(null);

    try {
      await updateRiskAnalysis(docItem.id, {
        titulo: titulo.trim(),
        deviceIds: selectedDeviceIds
      });

      setFeedbackSuccess("Cambios guardados exitosamente.");
      if (onUpdated) {
        onUpdated({
          ...docItem,
          titulo: titulo.trim(),
          deviceIds: selectedDeviceIds
        });
      }
      setTimeout(() => {
        setFeedbackSuccess(null);
        setMode('view');
      }, 1000);
    } catch (err) {
      console.error("Error al actualizar análisis de riesgo:", err);
      setFeedbackError("No se pudieron guardar los cambios. Intenta nuevamente.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    // Revertir cambios locales a lo que tenía docItem
    setTitulo(docItem.titulo || docItem.fileName || '');
    setSelectedDeviceIds(docItem.deviceIds || []);
    setFeedbackError(null);
    setMode('view');
  };

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #E2E8F0'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Panel */}
        <div style={{
          padding: '16px 24px',
          backgroundColor: '#FAF9F6',
          borderBottom: '1px solid #D6D3D1',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: '#E6FFFA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0F766E'
            }}>
              <FileText size={20} />
            </div>
            <div>
              <span style={{ 
                fontSize: '11px', 
                fontWeight: '700', 
                textTransform: 'uppercase', 
                letterSpacing: '0.8px',
                color: '#0F766E' 
              }}>
                Análisis de Riesgo (DC-85)
              </span>
              <h3 style={{ 
                margin: '2px 0 0 0', 
                color: '#1E293B', 
                fontSize: '17px', 
                fontWeight: '700' 
              }}>
                {mode === 'edit' ? 'Editar Documento' : 'Detalles del Documento'}
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {mode === 'view' ? (
              puedeEditar && <button
                onClick={() => setMode('edit')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#0F766E',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '6px 14px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                <Edit3 size={15} /> Modo Editar
              </button>
            ) : (
              <button
                onClick={handleCancelEdit}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '6px',
                  padding: '6px 14px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                <Eye size={15} /> Modo Ver
              </button>
            )}

            <button 
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#64748B',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Mensajes de Feedback */}
        {feedbackError && (
          <div style={{
            margin: '16px 24px 0 24px',
            padding: '10px 14px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#B91C1C',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} />
            {feedbackError}
          </div>
        )}

        {feedbackSuccess && (
          <div style={{
            margin: '16px 24px 0 24px',
            padding: '10px 14px',
            backgroundColor: '#F0FDF4',
            border: '1px solid #86EFAC',
            borderRadius: '6px',
            color: '#15803D',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} />
            {feedbackSuccess}
          </div>
        )}

        {/* Cuerpo del Modal con Scroll */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>

          {/* Campo: Nombre del Documento */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '13px', 
              fontWeight: '600', 
              color: '#475569',
              marginBottom: '6px'
            }}>
              Nombre del documento
            </label>
            {mode === 'edit' ? (
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Nombre del documento..."
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #0F766E',
                  outline: 'none',
                  fontSize: '14px',
                  color: '#1E293B',
                  backgroundColor: '#FFFFFF'
                }}
              />
            ) : (
              <div style={{
                padding: '10px 14px',
                backgroundColor: '#FAF9F6',
                borderRadius: '6px',
                border: '1px solid #E2E8F0',
                color: '#1E293B',
                fontSize: '15px',
                fontWeight: '600'
              }}>
                {titulo}
              </div>
            )}
          </div>

          {/* Campo: Metadatos y Fecha de Creación */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '12px', 
            marginBottom: '20px' 
          }}>
            <div style={{
              backgroundColor: '#FAF9F6',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              padding: '12px 14px'
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748B', fontWeight: '500' }}>
                <Calendar size={14} /> Fecha de creación
              </span>
              <span style={{ display: 'block', marginTop: '4px', fontSize: '13px', fontWeight: '600', color: '#1E293B' }}>
                {formattedDate}
              </span>
            </div>

            <div style={{
              backgroundColor: '#FAF9F6',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748B', fontWeight: '500' }}>
                  <FileText size={14} /> Archivo PDF
                </span>
                <span style={{ 
                  display: 'block', 
                  marginTop: '4px', 
                  fontSize: '13px', 
                  fontWeight: '600', 
                  color: '#1E293B',
                  maxWidth: '180px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }} title={docItem?.fileName}>
                  {docItem?.fileName || 'Documento.pdf'}
                </span>
              </div>
              {onOpenPdf && docItem?.fileUrl && (
                <button
                  type="button"
                  onClick={() => onOpenPdf(docItem)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: '#0F766E',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    padding: '4px 6px'
                  }}
                >
                  <ExternalLink size={14} /> Ver
                </button>
              )}
            </div>
          </div>

          {/* ========================================================== */}
          {/* SECCIÓN DISPOSITIVOS: MODO 'VER' (ESTRICTO)                */}
          {/* ========================================================== */}
          {mode === 'view' && (
            <div>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                marginBottom: '10px'
              }}>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '13px', 
                  fontWeight: '600', 
                  color: '#475569' 
                }}>
                  <Layers size={15} color="#0F766E" /> Dispositivos vinculados ({linkedDevices.length})
                </label>
                <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Solo vinculados a este documento
                </span>
              </div>

              {loadingCatalog ? (
                <div style={{ 
                  padding: '30px', 
                  textAlign: 'center', 
                  color: '#64748B', 
                  fontSize: '13px',
                  backgroundColor: '#FAF9F6',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}>
                  <Loader2 size={18} className="animate-spin" style={{ margin: '0 auto 8px auto' }} />
                  Cargando información de dispositivos y zonas...
                </div>
              ) : linkedDevices.length === 0 ? (
                <div style={{ 
                  padding: '24px', 
                  textAlign: 'center', 
                  color: '#64748B', 
                  fontSize: '13px',
                  backgroundColor: '#FAF9F6',
                  borderRadius: '8px',
                  border: '1px dashed #CBD5E1'
                }}>
                  Este documento no tiene dispositivos vinculados actualmente.
                </div>
              ) : (
                <div style={{ 
                  maxHeight: '260px', 
                  overflowY: 'auto', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  padding: '10px',
                  backgroundColor: '#FAF9F6'
                }}>
                  {linkedDevices.map((dev) => (
                    <div 
                      key={dev.id}
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          backgroundColor: '#0F766E' 
                        }} />
                        <span style={{ fontSize: '14px', fontWeight: '600', color: '#1E293B' }}>
                          {dev.nombre || dev.tipo || `Dispositivo ${dev.id.substring(0, 6)}`}
                        </span>
                      </div>

                      {/* Etiqueta visual de la Zona extraída */}
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        backgroundColor: '#E6FFFA',
                        color: '#0F766E',
                        border: '1px solid #B2F5EA',
                        fontSize: '12px',
                        fontWeight: '600',
                        padding: '3px 10px',
                        borderRadius: '12px',
                        whiteSpace: 'nowrap'
                      }}>
                        📍 {dev.zonaNombre}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* SECCIÓN DISPOSITIVOS: MODO 'EDITAR' (CATÁLOGO COMPLETO)     */}
          {/* ========================================================== */}
          {mode === 'edit' && (
            <div>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                marginBottom: '10px'
              }}>
                <label style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  fontSize: '13px', 
                  fontWeight: '600', 
                  color: '#475569' 
                }}>
                  <Layers size={15} color="#0F766E" /> Catálogo completo ({selectedDeviceIds.length} seleccionados)
                </label>
                <span style={{ fontSize: '11px', color: '#64748B' }}>
                  Marca o desmarca para vincular
                </span>
              </div>

              {loadingCatalog ? (
                <div style={{ 
                  padding: '30px', 
                  textAlign: 'center', 
                  color: '#64748B', 
                  fontSize: '13px',
                  backgroundColor: '#FAF9F6',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0'
                }}>
                  <Loader2 size={18} className="animate-spin" style={{ margin: '0 auto 8px auto' }} />
                  Cargando catálogo completo de dispositivos...
                </div>
              ) : (
                <div style={{ 
                  maxHeight: '280px', 
                  overflowY: 'auto', 
                  border: '1px solid #CBD5E1', 
                  borderRadius: '8px', 
                  padding: '12px', 
                  backgroundColor: '#FAF9F6' 
                }}>
                  {Object.entries(devicesByZone).map(([zoneName, devs]) => {
                    const isCollapsed = collapsedZones[zoneName];
                    const selectedCountInZone = devs.filter(d => selectedDeviceIds.includes(d.id)).length;

                    return (
                      <div key={zoneName} style={{ marginBottom: '10px' }}>
                        {/* Cabecera de Zona */}
                        <div 
                          onClick={() => toggleZoneCollapse(zoneName)}
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {isCollapsed ? <ChevronRight size={15} color="#64748B" /> : <ChevronDown size={15} color="#0F766E" />}
                            <span style={{ fontSize: '13px', fontWeight: '700', color: '#1E293B', textTransform: 'uppercase' }}>
                              {zoneName}
                            </span>
                          </div>
                          <span style={{ 
                            fontSize: '11px', 
                            fontWeight: '600', 
                            color: selectedCountInZone > 0 ? '#0F766E' : '#94A3B8',
                            backgroundColor: selectedCountInZone > 0 ? '#E6FFFA' : '#F1F5F9',
                            padding: '2px 8px',
                            borderRadius: '10px'
                          }}>
                            {selectedCountInZone} / {devs.length}
                          </span>
                        </div>

                        {/* Lista de Dispositivos de la Zona */}
                        {!isCollapsed && (
                          <div style={{ 
                            display: 'flex', 
                            flexDirection: 'column', 
                            gap: '4px', 
                            padding: '6px 0 6px 12px' 
                          }}>
                            {devs.map(dev => {
                              const isChecked = selectedDeviceIds.includes(dev.id);
                              return (
                                <label 
                                  key={dev.id} 
                                  style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: '10px', 
                                    padding: '6px 8px',
                                    borderRadius: '4px',
                                    backgroundColor: isChecked ? '#F0FDFA' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    color: isChecked ? '#0F766E' : '#334155'
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleToggleDevice(dev.id)}
                                    style={{ accentColor: '#0F766E', cursor: 'pointer' }}
                                  />
                                  <span style={{ fontWeight: isChecked ? '600' : '400' }}>
                                    {dev.nombre || dev.tipo || `Dispositivo ${dev.id.substring(0,6)}`}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer del Modal */}
        <div style={{
          padding: '14px 24px',
          backgroundColor: '#FAF9F6',
          borderTop: '1px solid #D6D3D1',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '10px'
        }}>
          {mode === 'edit' ? (
            <>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSaving}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={isSaving}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#0F766E',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: isSaving ? 'not-allowed' : 'pointer'
                }}
              >
                {isSaving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Guardando...
                  </>
                ) : (
                  <>
                    <Save size={15} /> Guardar Cambios
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 18px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Cerrar
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
