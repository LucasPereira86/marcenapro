import { useState, useEffect } from 'react'
import { X, Upload, Trash2, Image as ImageIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'

interface QuotePhotosModalProps {
    quoteId: string
    quoteTitle: string
    onClose: () => void
}

interface QuoteImage {
    id: string
    url: string
    created_at: string
}

export default function QuotePhotosModal({ quoteId, quoteTitle, onClose }: QuotePhotosModalProps) {
    const [images, setImages] = useState<QuoteImage[]>([])
    const [uploading, setUploading] = useState(false)
    const [loading, setLoading] = useState(true)

    const loadImages = async () => {
        setLoading(true)
        const { data } = await supabase
            .from('quote_images')
            .select('*')
            .eq('quote_id', quoteId)
            .order('created_at', { ascending: false })

        if (data) setImages(data)
        setLoading(false)
    }

    // Load images
    useEffect(() => {
        loadImages()
    }, [quoteId])

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return

        setUploading(true)
        const file = e.target.files[0]
        const fileExt = file.name.split('.').pop()
        const fileName = `${quoteId}/${Date.now()}.${fileExt}`

        // 1. Upload to Storage
        const { error: uploadError } = await supabase.storage
            .from('quote_images')
            .upload(fileName, file)

        if (uploadError) {
            alert('Erro no upload: ' + uploadError.message)
            setUploading(false)
            return
        }

        // 2. Get Public URL
        const { data: { publicUrl } } = supabase.storage
            .from('quote_images')
            .getPublicUrl(fileName)

        // 3. Save to DB
        const { error: dbError } = await supabase
            .from('quote_images')
            .insert({
                quote_id: quoteId,
                url: publicUrl
            })

        if (dbError) {
            alert('Erro ao salvar no banco: ' + dbError.message)
        } else {
            await loadImages()
        }
        setUploading(false)
    }

    const handleDelete = async (id: string, url: string) => {
        if (!confirm('Excluir esta foto?')) return

        // Extract path from URL for storage deletion
        // URL format: .../quote_images/quote_id/filename.ext
        const path = url.split('/quote_images/')[1]

        if (path) {
            await supabase.storage.from('quote_images').remove([path])
        }

        const { error } = await supabase.from('quote_images').delete().eq('id', id)

        if (error) {
            alert('Erro ao excluir: ' + error.message)
        } else {
            loadImages()
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
                <div className="modal-header">
                    <h3 className="modal-title">Fotos: {quoteTitle}</h3>
                    <button className="btn btn-ghost" onClick={onClose}><X size={20} /></button>
                </div>

                <div className="modal-body">
                    {/* Upload Area */}
                    <div style={{
                        border: '2px dashed var(--border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1.5rem',
                        textAlign: 'center',
                        marginBottom: '1rem',
                        cursor: 'pointer',
                        background: uploading ? 'rgba(0,0,0,0.05)' : 'transparent'
                    }}>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleUpload}
                            style={{ display: 'none' }}
                            id="file-upload"
                            disabled={uploading}
                        />
                        <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'block' }}>
                            {uploading ? (
                                <p>Enviando...</p>
                            ) : (
                                <>
                                    <Upload className="mx-auto mb-2 text-muted" />
                                    <p className="text-muted">Clique para adicionar uma foto</p>
                                </>
                            )}
                        </label>
                    </div>

                    {/* Gallery */}
                    {loading ? (
                        <p className="text-center text-muted">Carregando fotos...</p>
                    ) : images.length === 0 ? (
                        <div className="text-center text-muted py-4">
                            <ImageIcon size={32} className="mx-auto mb-2 opacity-50" />
                            <p>Nenhuma foto anexada ainda.</p>
                        </div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                            gap: '0.5rem'
                        }}>
                            {images.map(img => (
                                <div key={img.id} style={{ position: 'relative', aspectRatio: '1/1' }}>
                                    <img
                                        src={img.url}
                                        alt="Projeto"
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            borderRadius: 'var(--radius-sm)',
                                            border: '1px solid var(--border)'
                                        }}
                                    />
                                    <button
                                        onClick={() => handleDelete(img.id, img.url)}
                                        style={{
                                            position: 'absolute',
                                            top: 2,
                                            right: 2,
                                            background: 'rgba(0,0,0,0.6)',
                                            color: '#fff',
                                            border: 'none',
                                            borderRadius: '50%',
                                            width: 24,
                                            height: 24,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={onClose}>Fechar</button>
                </div>
            </div>
        </div>
    )
}
