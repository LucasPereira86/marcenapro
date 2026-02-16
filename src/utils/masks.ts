export const maskPhone = (value: string) => {
    if (!value) return ''

    // Remove all non-digits
    const digits = value.replace(/\D/g, '')

    // Format based on length (11 for mobile, 10 for landline)
    if (digits.length <= 10) {
        return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3')
    } else {
        return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3')
    }
}

export const maskCurrency = (value: string | number) => {
    if (!value) return 'R$ 0,00'

    const number = Number(value)
    if (isNaN(number)) return 'R$ 0,00'

    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(number)
}

export const unmask = (value: string) => {
    if (!value) return ''
    return value.replace(/\D/g, '')
}

export const maskCPF = (value: string) => {
    if (!value) return ''
    const digits = value.replace(/\D/g, '')
    return digits
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})/, '$1-$2')
        .replace(/(-\d{2})\d+?$/, '$1') // Limit length
}

export const maskCEP = (value: string) => {
    return value
        .replace(/\D/g, '')
        .replace(/^(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{3})\d+?$/, '$1')
}

export const maskCPFCNPJ = (value: string) => {
    const digits = value.replace(/\D/g, '')

    if (digits.length <= 11) {
        // CPF
        return digits
            .replace(/(\d{3})(\d)/, '$1.$2')
            .replace(/(\d{3})(\d)/, '$1.$2')
            .replace(/(\d{3})(\d{1,2})/, '$1-$2')
            .replace(/(-\d{2})\d+?$/, '$1')
    } else {
        // CNPJ
        return digits
            .replace(/^(\d{2})(\d)/, '$1.$2')
            .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
            .replace(/\.(\d{3})(\d)/, '.$1/$2')
            .replace(/(\d{4})(\d)/, '$1-$2')
            .replace(/(-\d{2})\d+?$/, '$1')
    }
}
