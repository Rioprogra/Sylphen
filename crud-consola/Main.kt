import java.sql.DriverManager

// CRUD de la tabla USUARIO de sylphen_db, en consola.
// Todo en el main, menú con puro if / else if.
fun main() {
    // Conexión a MySQL de XAMPP (usuario root, sin contraseña)
    val url = "jdbc:mysql://localhost:3306/sylphen_db"
    val con = DriverManager.getConnection(url, "root", "")
    println("Conectado a sylphen_db")

    var opcion = 0
    while (opcion != 5) {
        println("\n--- MENU USUARIOS ---")
        println("1. Agregar")
        println("2. Ver todos")
        println("3. Modificar")
        println("4. Eliminar")
        println("5. Salir")
        print("Opcion: ")
        opcion = readln().toInt()

        if (opcion == 1) {
            // CREATE
            print("Nombre: ")
            val nombre = readln()
            print("Usuario: ")
            val usuario = readln()
            print("Correo: ")
            val correo = readln()
            print("Password: ")
            val password = readln()

            val ps = con.prepareStatement(
                "INSERT INTO USUARIO (nombre, usuario, correo, password) VALUES (?, ?, ?, ?)")
            ps.setString(1, nombre)
            ps.setString(2, usuario)
            ps.setString(3, correo)
            ps.setString(4, password)
            ps.executeUpdate()
            println("Usuario agregado")

        } else if (opcion == 2) {
            // READ
            val st = con.createStatement()
            val rs = st.executeQuery("SELECT * FROM USUARIO")
            while (rs.next()) {
                println("${rs.getInt("id_usuario")} | ${rs.getString("nombre")} | " +
                        "${rs.getString("usuario")} | ${rs.getString("correo")} | ${rs.getString("rol")}")
            }

        } else if (opcion == 3) {
            // UPDATE
            print("ID a modificar: ")
            val id = readln().toInt()
            print("Nuevo nombre: ")
            val nombre = readln()
            print("Nuevo correo: ")
            val correo = readln()

            val ps = con.prepareStatement(
                "UPDATE USUARIO SET nombre = ?, correo = ? WHERE id_usuario = ?")
            ps.setString(1, nombre)
            ps.setString(2, correo)
            ps.setInt(3, id)
            val filas = ps.executeUpdate()
            if (filas > 0) {
                println("Usuario modificado")
            } else {
                println("No existe ese ID")
            }

        } else if (opcion == 4) {
            // DELETE
            print("ID a eliminar: ")
            val id = readln().toInt()

            val ps = con.prepareStatement("DELETE FROM USUARIO WHERE id_usuario = ?")
            ps.setInt(1, id)
            val filas = ps.executeUpdate()
            if (filas > 0) {
                println("Usuario eliminado")
            } else {
                println("No existe ese ID")
            }

        } else if (opcion == 5) {
            println("Adios")

        } else {
            println("Opcion no valida")
        }
    }

    con.close()
}
