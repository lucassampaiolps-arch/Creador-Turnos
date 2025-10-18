// Clase para gestionar los turnos
class ShiftManager {
    constructor() {
        this.shifts = this.loadShifts();
        this.currentEditingId = null;
    }
    
    // Cargar turnos desde localStorage
    loadShifts() {
        const savedShifts = localStorage.getItem('workShifts');
        return savedShifts ? JSON.parse(savedShifts) : [];
    }
    
    // Guardar turnos en localStorage
    saveShifts() {
        localStorage.setItem('workShifts', JSON.stringify(this.shifts));
    }
    
    // Agregar un nuevo turno
    addShift(shiftData) {
        const newShift = {
            id: Date.now().toString(),
            ...shiftData
        };
        
        this.shifts.push(newShift);
        this.saveShifts();
        return newShift;
    }
    
    // Editar un turno existente
    editShift(id, updatedData) {
        const index = this.shifts.findIndex(shift => shift.id === id);
        if (index !== -1) {
            this.shifts[index] = { ...this.shifts[index], ...updatedData };
            this.saveShifts();
            return true;
        }
        return false;
    }
    
    // Eliminar un turno
    deleteShift(id) {
        const index = this.shifts.findIndex(shift => shift.id === id);
        if (index !== -1) {
            this.shifts.splice(index, 1);
            this.saveShifts();
            return true;
        }
        return false;
    }
    
    // Obtener todos los turnos (con filtros opcionales)
    getShifts(filters = {}) {
        let filteredShifts = [...this.shifts];
        
        if (filters.date) {
            filteredShifts = filteredShifts.filter(shift => shift.date === filters.date);
        }
        
        if (filters.department) {
            filteredShifts = filteredShifts.filter(shift => 
                shift.department.toLowerCase().includes(filters.department.toLowerCase())
            );
        }
        
        if (filters.type) {
            filteredShifts = filteredShifts.filter(shift => shift.type === filters.type);
        }
        
        return filteredShifts;
    }
    
    // Obtener un turno por ID
    getShiftById(id) {
        return this.shifts.find(shift => shift.id === id);
    }
}

// Clase para la interfaz de usuario
class ShiftUI {
    constructor() {
        this.shiftManager = new ShiftManager();
        this.form = document.getElementById('shiftForm');
        this.shiftsList = document.getElementById('shiftsList');
        this.notification = document.getElementById('notification');
        
        this.initializeEventListeners();
        this.renderShifts();
    }
    
    // Inicializar event listeners
    initializeEventListeners() {
        // Envío del formulario
        this.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Filtros
        document.getElementById('filterDate').addEventListener('change', () => this.renderShifts());
        document.getElementById('filterDepartment').addEventListener('input', () => this.renderShifts());
        document.getElementById('filterType').addEventListener('change', () => this.renderShifts());
    }
    
    // Manejar el envío del formulario
    handleFormSubmit(e) {
        e.preventDefault();
        
        const employeeName = document.getElementById('employeeName').value;
        const date = document.getElementById('shiftDate').value;
        const type = document.getElementById('shiftType').value;
        const department = document.getElementById('department').value;
        const notes = document.getElementById('notes').value;
        
        const shiftData = {
            employeeName,
            date,
            type,
            department,
            notes
        };
        
        // Validación básica
        if (!shiftData.employeeName || !shiftData.date || !shiftData.type || !shiftData.department) {
            this.showNotification('Por favor, complete todos los campos obligatorios', 'error');
            return;
        }
        
        if (this.shiftManager.currentEditingId) {
            // Editar turno existente
            if (this.shiftManager.editShift(this.shiftManager.currentEditingId, shiftData)) {
                this.showNotification('Turno actualizado correctamente', 'success');
                this.shiftManager.currentEditingId = null;
                document.querySelector('#shiftForm button[type="submit"]').textContent = 'Guardar Turno';
            }
        } else {
            // Crear nuevo turno
            this.shiftManager.addShift(shiftData);
            this.showNotification('Turno creado correctamente', 'success');
        }
        
        this.form.reset();
        this.renderShifts();
    }
    
    // Renderizar la lista de turnos
    renderShifts() {
        const filters = {
            date: document.getElementById('filterDate').value,
            department: document.getElementById('filterDepartment').value,
            type: document.getElementById('filterType').value
        };
        
        const shifts = this.shiftManager.getShifts(filters);
        
        if (shifts.length === 0) {
            this.shiftsList.innerHTML = `
                <div class="empty-state">
                    <i>📋</i>
                    <h3>No hay turnos programados</h3>
                    <p>Agrega un nuevo turno usando el formulario</p>
                </div>
            `;
            return;
        }
        
        this.shiftsList.innerHTML = shifts.map(shift => this.createShiftCard(shift)).join('');
    }
    
    // Crear tarjeta de turno
    createShiftCard(shift) {
        const typeLabels = {
            morning: 'Mañana',
            afternoon: 'Tarde',
            night: 'Noche',
            weekend: 'Fin de semana'
        };
        
        const typeColors = {
            morning: 'shift-type-morning',
            afternoon: 'shift-type-afternoon',
            night: 'shift-type-night',
            weekend: 'shift-type-weekend'
        };
        
        const formattedDate = this.formatDate(shift.date);
        
        return `
            <div class="shift-card ${typeColors[shift.type]}">
                <div class="shift-header">
                    <div class="shift-title">${shift.employeeName}</div>
                    <div class="shift-date">${formattedDate}</div>
                </div>
                
                <div class="shift-details">
                    <div class="shift-detail">
                        <span class="detail-label">Tipo de turno</span>
                        <span class="detail-value">${typeLabels[shift.type]}</span>
                    </div>
                    
                    <div class="shift-detail">
                        <span class="detail-label">Departamento</span>
                        <span class="detail-value">${shift.department}</span>
                    </div>
                </div>
                
                ${shift.notes ? `<div class="shift-notes"><strong>Notas:</strong> ${shift.notes}</div>` : ''}
                
                <div class="shift-actions">
                    <button class="btn btn-warning btn-small" onclick="shiftUI.editShift('${shift.id}')">Editar</button>
                    <button class="btn btn-danger btn-small" onclick="shiftUI.deleteShift('${shift.id}')">Eliminar</button>
                </div>
            </div>
        `;
    }
    
    // Formatear fecha
    formatDate(dateString) {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('es-ES', options);
    }
    
    // Editar turno
    editShift(id) {
        const shift = this.shiftManager.getShiftById(id);
        if (!shift) return;
        
        document.getElementById('employeeName').value = shift.employeeName;
        document.getElementById('shiftDate').value = shift.date;
        document.getElementById('shiftType').value = shift.type;
        document.getElementById('department').value = shift.department;
        document.getElementById('notes').value = shift.notes || '';
        
        this.shiftManager.currentEditingId = id;
        document.querySelector('#shiftForm button[type="submit"]').textContent = 'Actualizar Turno';
        
        // Desplazarse al formulario
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
    }
    
    // Eliminar turno
    deleteShift(id) {
        if (confirm('¿Está seguro de que desea eliminar este turno?')) {
            if (this.shiftManager.deleteShift(id)) {
                this.showNotification('Turno eliminado correctamente', 'success');
                this.renderShifts();
            }
        }
    }
    
    // Mostrar notificación
    showNotification(message, type) {
        this.notification.textContent = message;
        this.notification.className = `notification ${type}`;
        this.notification.classList.add('show');
        
        setTimeout(() => {
            this.notification.classList.remove('show');
        }, 3000);
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.shiftUI = new ShiftUI();
    
    // Establecer la fecha mínima en el formulario como hoy
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('shiftDate').min = today;
    document.getElementById('filterDate').min = today;
});