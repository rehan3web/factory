const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const compileSuiToken = async (params) => {
    const response = await fetch(`${API_URL}/api/sui/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to compile SUI contract');
    }
    return response.json();
};
