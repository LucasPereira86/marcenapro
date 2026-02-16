import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { supabase } from '../lib/supabase'
import type { Quote } from '../hooks/useQuotes'

interface Profile {
    company_name?: string
    phone?: string
    email?: string
}

const getBase64FromUrl = async (url: string): Promise<string> => {
    const data = await fetch(url)
    const blob = await data.blob()
    return new Promise((resolve) => {
        const reader = new FileReader()
        reader.readAsDataURL(blob)
        reader.onloadend = () => {
            const base64data = reader.result as string
            resolve(base64data)
        }
    })
}

export const generateQuotePDF = async (quote: Quote, profile: Profile | null) => {
    const doc = new jsPDF()

    // --- Header ---
    const companyName = profile?.company_name || 'Minha Marcenaria'
    const companyPhone = profile?.phone || ''

    doc.setFontSize(22)
    doc.text(companyName, 20, 20)

    doc.setFontSize(10)
    doc.text(`Telefone: ${companyPhone}`, 20, 28)

    // Line separator
    doc.setLineWidth(0.5)
    doc.line(20, 35, 190, 35)

    // --- Client Details ---
    doc.setFontSize(14)
    doc.text('Orçamento', 20, 48)

    doc.setFontSize(10)
    doc.text(`Cliente: ${quote.client_name}`, 20, 56)

    let nextY = 62
    if (quote.client_email) {
        doc.text(`Email: ${quote.client_email}`, 20, nextY)
        nextY += 6
    }
    if (quote.client_phone) {
        doc.text(`Telefone: ${quote.client_phone}`, 20, nextY)
        nextY += 6
    }

    // Fetch full client details if available
    if (quote.client_id) {
        const { data: client } = await supabase
            .from('clients')
            .select('*')
            .eq('id', quote.client_id)
            .single()

        if (client) {
            if (client.cpf_cnpj) {
                doc.text(`CPF/CNPJ: ${client.cpf_cnpj}`, 20, nextY)
                nextY += 6
            }
            if (client.street) {
                const address = `${client.street}, ${client.number || ''} ${client.complement ? ' - ' + client.complement : ''}`
                const cityState = `${client.neighborhood || ''} - ${client.city}/${client.state || ''} - CEP: ${client.zip_code || ''}`

                doc.text(`Endereço: ${address}`, 20, nextY)
                nextY += 6
                doc.text(cityState, 20, nextY)
            }
        }
    }

    doc.text(`Data: ${new Date(quote.created_at).toLocaleDateString('pt-BR')}`, 140, 48)
    doc.text(`Validade: ${quote.valid_until ? new Date(quote.valid_until).toLocaleDateString('pt-BR') : '15 dias'}`, 140, 54)

    // --- Items Table ---
    const tableColumn = ["Ambiente", "Descrição", "Material", "Medidas (LxMxP)", "Qtd", "Total"]
    const tableRows: any[] = []

    quote.items?.forEach(item => {
        const itemData = [
            item.room,
            item.description,
            item.material, // Material column
            `${item.width} x ${item.height} x ${item.depth}`, // Measures combined
            item.quantity,
            new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total)
        ]
        tableRows.push(itemData)
    })

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 80,
        theme: 'grid',
        headStyles: { fillColor: [200, 155, 60] }, // Gold color matching theme
        styles: { fontSize: 9 },
    })

    // --- Grand Total ---
    // @ts-ignore
    const finalY = doc.lastAutoTable.finalY + 10

    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(`Total Geral: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quote.total)}`, 140, finalY)

    // --- Footer ---
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.text(quote.notes || '', 20, finalY + 20)

    // --- Photos ---
    try {
        const { data: images } = await supabase
            .from('quote_images')
            .select('url')
            .eq('quote_id', quote.id)

        if (images && images.length > 0) {
            doc.addPage()
            doc.setFontSize(14)
            doc.setFont('helvetica', 'bold')
            doc.text('Anexos / Projetos', 20, 20)

            let lastY = 30

            for (const img of images) {
                try {
                    const base64 = await getBase64FromUrl(img.url)
                    // Add image fitting within width, keeping aspect ratio (simplified to square/rect)
                    // x, y, w, h
                    doc.addImage(base64, 'JPEG', 20, lastY, 170, 100)
                    lastY += 110 // Add spacing for next image

                    // If simple pagination needed
                    if (lastY > 250) {
                        doc.addPage()
                        lastY = 20
                    }
                } catch (e) {
                    console.error('Erro ao adicionar imagem ao PDF:', e)
                }
            }
        }
    } catch (err) {
        console.error('Erro ao buscar imagens:', err)
    }

    // Save
    doc.save(`orcamento_${quote.client_name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`)
}
